from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, File, Form, UploadFile

from app.database import db
from app.services.extraction_service import ExtractionService
from app.services.flag_service import FlagService
from app.services.gemini_service import GeminiService
from app.services.storage_service import StorageService
from app.services.vendor_service import find_or_create_vendor
from app.utils.dates import parse_expiration_date

router = APIRouter(prefix="/api/documents", tags=["documents"])

extractor = ExtractionService()
storage = StorageService()
gemini = GeminiService()
flagger = FlagService()


@router.get("")
async def list_documents(document_type: Optional[str] = None, status: Optional[str] = None) -> list[dict]:
    rows = await db.document.find_many(include={"vendor": True}, order={"createdAt": "desc"})
    now = datetime.now(timezone.utc)
    soon = now + timedelta(days=30)
    docs: list[dict] = []
    for row in rows:
        row_status = "active"
        if row.expirationDate and row.expirationDate < now:
            row_status = "expired"
        elif row.expirationDate and row.expirationDate >= now and row.expirationDate <= soon:
            row_status = "expiring"

        item = {
            "id": row.id,
            "vendor": row.vendor.name if row.vendor else "Unknown",
            "type": row.documentType,
            "expiration": row.expirationDate,
            "confidence": row.confidenceScore,
            "uploadDate": row.createdAt,
            "status": row_status,
            "fileUrl": row.fileUrl,
            "invoiceNumber": row.invoiceNumber,
        }
        docs.append(item)

    if document_type:
        docs = [d for d in docs if d["type"] == document_type]
    if status:
        docs = [d for d in docs if d["status"] == status]
    return docs


@router.post("/upload")
async def upload_document(file: UploadFile = File(...), vendor_name: str = Form("Unknown Vendor")) -> dict:
    content = await file.read()
    file_url = storage.upload_attachment(file.filename, content, file.content_type or "application/octet-stream")
    text = extractor.extract_text(content, file.content_type or "")
    extraction = await gemini.extract_document(text)

    extracted_name = extraction.get("vendor_name") or vendor_name
    vendor = await find_or_create_vendor(
        extracted_name,
        sender=None,
        contact_email=extraction.get("vendor_contact_email"),
    )

    doc = await db.document.create(
        data={
            "vendorId": vendor.id,
            "documentType": extraction.get("document_type", "Unknown"),
            "fileUrl": file_url,
            "extractedText": text,
            "expirationDate": parse_expiration_date(extraction.get("expiration_date")),
            "invoiceNumber": extraction.get("invoice_number"),
            "totalAmount": extraction.get("total_amount"),
            "aiSummary": extraction.get("summary", ""),
            "confidenceScore": float(extraction.get("confidence_score") or 0.0),
        }
    )
    await flagger.flag_document(doc.id, extraction)
    return {"id": doc.id, "fileUrl": file_url}

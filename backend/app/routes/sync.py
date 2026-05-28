import socket

from fastapi import APIRouter, HTTPException

from app.config import settings
from app.database import db
from app.routes.auth import oauth_tokens
from app.schemas import SyncResponse
from app.services.extraction_service import ExtractionService
from app.services.flag_service import FlagService
from app.services.gemini_service import GeminiService
from app.services.gmail_service import GmailService
from app.services.storage_service import StorageService
from app.services.vendor_service import find_or_create_vendor
from app.utils.dates import parse_expiration_date

router = APIRouter(prefix="/api/sync", tags=["sync"])

gmail_service = GmailService()
gemini_service = GeminiService()
extractor = ExtractionService()
storage = StorageService()
flagger = FlagService()


@router.post("/gmail", response_model=SyncResponse)
async def sync_gmail() -> SyncResponse:
    if not oauth_tokens.get("token"):
        raise HTTPException(status_code=400, detail="Gmail not connected. Complete OAuth first.")

    try:
        messages = gmail_service.fetch_recent_with_attachments(oauth_tokens, settings.sync_lookback_days)
    except (socket.timeout, TimeoutError, OSError) as exc:
        raise HTTPException(
            status_code=504,
            detail="Gmail API timed out. Check your internet connection and try Sync again.",
        ) from exc
    messages = messages[: settings.sync_max_emails_per_run]
    processed_emails = 0
    processed_attachments = 0
    skipped_emails = 0

    for message in messages:
        existing = await db.email.find_unique(where={"gmailId": message["gmail_id"]})
        if existing and existing.processed:
            skipped_emails += 1
            continue

        email_classification = await gemini_service.classify_vendor_email(
            sender=message["sender"], subject=message["subject"], snippet=message["snippet"]
        )
        if not email_classification.get("is_vendor_related"):
            skipped_emails += 1
            continue

        email_row = await db.email.upsert(
            where={"gmailId": message["gmail_id"]},
            data={
                "create": {
                    "gmailId": message["gmail_id"],
                    "sender": message["sender"],
                    "subject": message["subject"],
                    "snippet": message["snippet"],
                    "processed": True,
                },
                "update": {"processed": True},
            },
        )
        processed_emails += 1

        for attachment in message["attachments"]:
            file_url = storage.upload_attachment(
                filename=attachment["filename"],
                content=attachment["content"],
                content_type=attachment["mime_type"],
            )
            raw_text = extractor.extract_text(attachment["content"], attachment["mime_type"])
            extraction = await gemini_service.extract_document(raw_text)

            vendor_name = extraction.get("vendor_name") or "Unknown Vendor"
            vendor = await find_or_create_vendor(
                vendor_name,
                sender=message["sender"],
                contact_email=extraction.get("vendor_contact_email"),
            )

            doc = await db.document.create(
                data={
                    "vendorId": vendor.id,
                    "emailId": email_row.id,
                    "documentType": extraction.get("document_type", "Unknown"),
                    "fileUrl": file_url,
                    "extractedText": raw_text,
                    "expirationDate": parse_expiration_date(extraction.get("expiration_date")),
                    "invoiceNumber": extraction.get("invoice_number"),
                    "totalAmount": extraction.get("total_amount"),
                    "aiSummary": extraction.get("summary", ""),
                    "confidenceScore": float(extraction.get("confidence_score") or 0.0),
                }
            )
            await flagger.flag_document(doc.id, extraction)
            processed_attachments += 1

    return SyncResponse(
        processed_emails=processed_emails,
        processed_attachments=processed_attachments,
        skipped_emails=skipped_emails,
    )

from datetime import datetime, timedelta, timezone

from app.config import settings
from app.database import db
from app.utils.dates import parse_expiration_date


class FlagService:
    async def flag_document(self, document_id: str, extraction: dict) -> None:
        flags: list[tuple[str, str]] = []
        now = datetime.now(timezone.utc)

        exp_dt = parse_expiration_date(extraction.get("expiration_date"))
        if exp_dt:
            if exp_dt < now:
                flags.append(("expired_document", "Document is expired."))
            elif exp_dt < now + timedelta(days=30):
                flags.append(("expiring_soon", "Document expires within 30 days."))

        if not extraction.get("vendor_name"):
            flags.append(("missing_vendor_name", "Vendor name could not be extracted."))

        confidence = float(extraction.get("confidence_score") or 0.0)
        if confidence < settings.low_confidence_threshold:
            flags.append(("low_confidence", "AI extraction confidence is low."))

        invoice_number = extraction.get("invoice_number")
        if invoice_number:
            duplicate = await db.document.find_first(where={"invoiceNumber": invoice_number, "id": {"not": document_id}})
            if duplicate:
                flags.append(("duplicate_invoice", "Invoice number appears in another document."))

        for flag_type, message in flags:
            await db.flag.create(
                data={
                    "documentId": document_id,
                    "flagType": flag_type,
                    "message": message,
                }
            )

from datetime import datetime, timedelta, timezone

from fastapi import APIRouter

from app.database import db
from app.schemas import DashboardMetrics, DocumentListItem

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("/metrics", response_model=DashboardMetrics)
async def dashboard_metrics() -> DashboardMetrics:
    vendors = await db.vendor.count()
    documents = await db.document.count()
    now = datetime.now(timezone.utc)
    soon = now + timedelta(days=30)

    expiring_soon = await db.document.count(where={"expirationDate": {"gte": now, "lte": soon}})
    expired_docs = await db.document.count(where={"expirationDate": {"lt": now}})

    recent_rows = await db.document.find_many(order={"createdAt": "desc"}, include={"vendor": True}, take=8)
    recent = [
        DocumentListItem(
            id=row.id,
            vendor=row.vendor.name if row.vendor else None,
            type=row.documentType,
            expiration=row.expirationDate,
            confidence=row.confidenceScore,
            upload_date=row.createdAt,
            status="expired" if row.expirationDate and row.expirationDate < now else "active",
            file_url=row.fileUrl,
            invoice_number=row.invoiceNumber,
        )
        for row in recent_rows
    ]

    return DashboardMetrics(
        total_vendors=vendors,
        total_documents=documents,
        expiring_soon=expiring_soon,
        expired_docs=expired_docs,
        recent_documents=recent,
    )

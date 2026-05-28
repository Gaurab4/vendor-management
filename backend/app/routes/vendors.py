from fastapi import APIRouter, HTTPException

from app.database import db
from app.services.vendor_service import merge_duplicate_vendors

router = APIRouter(prefix="/api/vendors", tags=["vendors"])


@router.post("/merge-duplicates")
async def merge_duplicates() -> dict:
    """Merge vendors with the same normalized name (e.g. different casing)."""
    return await merge_duplicate_vendors()


@router.get("")
async def list_vendors() -> list[dict]:
    rows = await db.vendor.find_many(include={"documents": True}, order={"createdAt": "desc"})
    return [
        {
            "id": v.id,
            "name": v.name,
            "email": v.email,
            "documents": len(v.documents),
            "createdAt": v.createdAt,
        }
        for v in rows
    ]


@router.get("/{vendor_id}")
async def vendor_detail(vendor_id: str) -> dict:
    vendor = await db.vendor.find_unique(where={"id": vendor_id}, include={"documents": {"include": {"flags": True}}})
    if not vendor:
        raise HTTPException(status_code=404, detail="Vendor not found")
    return {
        "id": vendor.id,
        "name": vendor.name,
        "email": vendor.email,
        "documents": [
            {
                "id": d.id,
                "type": d.documentType,
                "createdAt": d.createdAt,
                "expirationDate": d.expirationDate,
                "summary": d.aiSummary,
                "flags": [{"type": f.flagType, "message": f.message, "resolved": f.resolved} for f in d.flags],
                "fileUrl": d.fileUrl,
            }
            for d in sorted(vendor.documents, key=lambda doc: doc.createdAt, reverse=True)
        ],
    }

from typing import Optional

from fastapi import APIRouter

from app.database import db

router = APIRouter(prefix="/api/flags", tags=["flags"])


@router.get("")
async def list_flags(resolved: Optional[bool] = None) -> list[dict]:
    where = {} if resolved is None else {"resolved": resolved}
    rows = await db.flag.find_many(where=where, include={"document": {"include": {"vendor": True}}}, order={"createdAt": "desc"})
    return [
        {
            "id": f.id,
            "type": f.flagType,
            "message": f.message,
            "resolved": f.resolved,
            "vendor": f.document.vendor.name if f.document and f.document.vendor else "Unknown",
            "documentType": f.document.documentType if f.document else "Unknown",
            "documentId": f.documentId,
            "createdAt": f.createdAt,
        }
        for f in rows
    ]


@router.post("/{flag_id}/resolve")
async def resolve_flag(flag_id: str) -> dict:
    await db.flag.update(where={"id": flag_id}, data={"resolved": True})
    return {"resolved": True}

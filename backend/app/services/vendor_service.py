import re
from typing import Optional

from app.database import db

UNKNOWN_VENDOR = "unknown vendor"


def normalize_vendor_name(name: str) -> str:
    """Stable key for matching vendors across emails (case, spacing, punctuation)."""
    if not name:
        return ""
    text = name.strip().lower()
    text = re.sub(r"[^\w\s]", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    for suffix in (" llc", " inc", " corp", " corporation", " co", " ltd", " limited", " group"):
        if text.endswith(suffix):
            text = text[: -len(suffix)].strip()
    return text


def canonical_display_name(name: str) -> str:
    cleaned = " ".join((name or "Unknown Vendor").strip().split()) or "Unknown Vendor"
    if cleaned.lower() == UNKNOWN_VENDOR:
        return "Unknown Vendor"
    return cleaned.title()


def parse_sender_email(sender: Optional[str]) -> Optional[str]:
    if not sender:
        return None
    match = re.search(r"[\w.+-]+@[\w.-]+\.\w+", sender)
    return match.group(0).lower() if match else None


def is_unknown_vendor_name(name: str) -> bool:
    norm = normalize_vendor_name(name)
    return not norm or norm == UNKNOWN_VENDOR


async def find_or_create_vendor(
    name: str,
    sender: Optional[str] = None,
    contact_email: Optional[str] = None,
):
    """
    Match vendors primarily by extracted legal name from the document.
    Do NOT merge different organizations just because Gmail sender is the same
    (common when testing by emailing yourself).
    """
    display_name = canonical_display_name(name)
    norm = normalize_vendor_name(display_name)
    contact = (contact_email or "").strip().lower() or None

    if norm and not is_unknown_vendor_name(display_name):
        vendors = await db.vendor.find_many()
        for vendor in vendors:
            if normalize_vendor_name(vendor.name) == norm:
                updates = {}
                if contact and not vendor.email:
                    updates["email"] = contact
                if len(display_name) > len(vendor.name) and display_name != vendor.name:
                    updates["name"] = display_name
                if updates:
                    vendor = await db.vendor.update(where={"id": vendor.id}, data=updates)
                return vendor

        return await db.vendor.create(
            data={
                "name": display_name,
                "email": contact,
            }
        )

    # Only fall back to message sender when document did not identify a vendor.
    sender_email = parse_sender_email(sender)
    if sender_email:
        vendors = await db.vendor.find_many()
        for vendor in vendors:
            if vendor.email and parse_sender_email(vendor.email) == sender_email:
                return vendor

    return await db.vendor.create(
        data={
            "name": display_name,
            "email": contact or sender,
        }
    )


async def merge_duplicate_vendors() -> dict:
    """Merge vendors that normalize to the same name; reassign documents."""
    vendors = await db.vendor.find_many(include={"documents": True})
    groups: dict[str, list] = {}
    for vendor in vendors:
        key = normalize_vendor_name(vendor.name)
        if not key:
            key = f"__unknown__{vendor.id}"
        groups.setdefault(key, []).append(vendor)

    merged_groups = 0
    removed = 0
    for group in groups.values():
        if len(group) < 2:
            continue
        merged_groups += 1
        primary = max(group, key=lambda v: (len(v.documents), len(v.name)))
        for other in group:
            if other.id == primary.id:
                continue
            await db.document.update_many(
                where={"vendorId": other.id},
                data={"vendorId": primary.id},
            )
            await db.vendor.delete(where={"id": other.id})
            removed += 1

    return {"merged_groups": merged_groups, "vendors_removed": removed}

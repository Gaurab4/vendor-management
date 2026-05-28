"""Remove all vendors, documents, emails, and flags from the database."""

import asyncio

from app.database import connect_db, db, disconnect_db


async def clear_all() -> None:
    await connect_db()
    flags = await db.flag.delete_many()
    docs = await db.document.delete_many()
    emails = await db.email.delete_many()
    vendors = await db.vendor.delete_many()
    await disconnect_db()
    print(
        f"Cleared: {flags} flags, {docs} documents, {emails} emails, {vendors} vendors."
    )


if __name__ == "__main__":
    asyncio.run(clear_all())

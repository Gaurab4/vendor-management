import asyncio

from app.database import connect_db, disconnect_db
from app.services.vendor_service import merge_duplicate_vendors


async def main() -> None:
    await connect_db()
    result = await merge_duplicate_vendors()
    await disconnect_db()
    print(f"Merged {result['merged_groups']} duplicate group(s), removed {result['vendors_removed']} vendor(s).")


if __name__ == "__main__":
    asyncio.run(main())

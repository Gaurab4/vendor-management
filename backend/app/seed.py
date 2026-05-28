"""Demo seeding disabled. Use Gmail sync or manual upload for real data."""

import asyncio

from app.database import connect_db, disconnect_db


async def seed() -> None:
    await connect_db()
    await disconnect_db()
    print("Seed skipped (demo data disabled). Use Gmail sync or document upload.")


if __name__ == "__main__":
    asyncio.run(seed())

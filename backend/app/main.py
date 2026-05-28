from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import connect_db, disconnect_db
from app.routes.auth import router as auth_router
from app.routes.dashboard import router as dashboard_router
from app.routes.documents import router as documents_router
from app.routes.flags import router as flags_router
from app.routes.sync import router as sync_router
from app.routes.vendors import router as vendors_router


@asynccontextmanager
async def lifespan(_app: FastAPI):
    print(f"[config] Gemini model: {settings.gemini_model} ({settings.gemini_requests_per_minute} req/min max)")
    await connect_db()
    yield
    await disconnect_db()


app = FastAPI(title="AI Vendor Compliance Inbox Copilot", version="0.1.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.backend_cors_origins],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(sync_router)
app.include_router(dashboard_router)
app.include_router(documents_router)
app.include_router(vendors_router)
app.include_router(flags_router)


@app.get("/healthz")
async def healthz() -> dict:
    return {
        "ok": True,
        "gemini_model": settings.gemini_model,
        "gemini_requests_per_minute": settings.gemini_requests_per_minute,
    }

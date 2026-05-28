from fastapi import APIRouter, Query
from fastapi.responses import HTMLResponse

from app.schemas import GmailAuthResponse, GmailOAuthCallback
from app.services.gmail_service import GmailService

router = APIRouter(prefix="/api/auth", tags=["auth"])
gmail_service = GmailService()

oauth_tokens: dict[str, str] = {}


@router.get("/gmail/url", response_model=GmailAuthResponse)
async def gmail_oauth_url() -> GmailAuthResponse:
    auth_url, _state = gmail_service.build_oauth_url()
    return GmailAuthResponse(auth_url=auth_url)


@router.post("/gmail/callback")
async def gmail_callback(payload: GmailOAuthCallback) -> dict:
    token_data = gmail_service.exchange_code(payload.code)
    oauth_tokens.clear()
    oauth_tokens.update(token_data)
    return {"connected": True}


@router.get("/gmail/callback", response_class=HTMLResponse)
async def gmail_callback_get(code: str = Query(...)) -> str:
    token_data = gmail_service.exchange_code(code)
    oauth_tokens.clear()
    oauth_tokens.update(token_data)
    return "<html><body><h3>Gmail connected. You can close this tab.</h3></body></html>"

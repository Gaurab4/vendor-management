import base64
import socket
import time
from datetime import datetime, timedelta
from typing import Any, Callable, Optional

import httplib2
from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import Flow
from google_auth_httplib2 import AuthorizedHttp
from googleapiclient.discovery import build

from app.config import settings

SCOPES = ["https://www.googleapis.com/auth/gmail.readonly"]
GMAIL_HTTP_TIMEOUT_SEC = 60
GMAIL_MAX_RESULTS = 15


class GmailService:
    def build_oauth_url(self) -> tuple[str, str]:
        flow = Flow.from_client_config(
            {
                "web": {
                    "client_id": settings.google_client_id,
                    "client_secret": settings.google_client_secret,
                    "auth_uri": "https://accounts.google.com/o/oauth2/auth",
                    "token_uri": "https://oauth2.googleapis.com/token",
                    "redirect_uris": [settings.google_redirect_uri],
                }
            },
            scopes=SCOPES,
            redirect_uri=settings.google_redirect_uri,
        )
        auth_url, state = flow.authorization_url(access_type="offline", include_granted_scopes="true", prompt="consent")
        return auth_url, state

    def exchange_code(self, code: str) -> dict[str, Any]:
        flow = Flow.from_client_config(
            {
                "web": {
                    "client_id": settings.google_client_id,
                    "client_secret": settings.google_client_secret,
                    "auth_uri": "https://accounts.google.com/o/oauth2/auth",
                    "token_uri": "https://oauth2.googleapis.com/token",
                    "redirect_uris": [settings.google_redirect_uri],
                }
            },
            scopes=SCOPES,
            redirect_uri=settings.google_redirect_uri,
        )
        flow.fetch_token(code=code)
        creds = flow.credentials
        return {
            "token": creds.token,
            "refresh_token": creds.refresh_token,
            "token_uri": creds.token_uri,
            "client_id": creds.client_id,
            "client_secret": creds.client_secret,
            "scopes": creds.scopes,
        }

    def _build_service(self, token_payload: dict[str, Any]):
        creds = Credentials.from_authorized_user_info(token_payload, scopes=SCOPES)
        http = httplib2.Http(timeout=GMAIL_HTTP_TIMEOUT_SEC)
        authorized_http = AuthorizedHttp(creds, http=http)
        return build("gmail", "v1", http=authorized_http, cache_discovery=False)

    def _execute_with_retry(self, request_factory: Callable, retries: int = 3) -> Any:
        last_error: Optional[Exception] = None
        for attempt in range(retries):
            try:
                return request_factory().execute()
            except (socket.timeout, TimeoutError, httplib2.ServerNotFoundError, OSError) as exc:
                last_error = exc
                if attempt >= retries - 1:
                    raise
                time.sleep(2**attempt)
        if last_error:
            raise last_error
        raise RuntimeError("Gmail request failed")

    def _decode_body(self, payload: dict[str, Any]) -> str:
        body_data = payload.get("body", {}).get("data")
        if body_data:
            return base64.urlsafe_b64decode(body_data.encode()).decode("utf-8", errors="ignore")
        return ""

    def fetch_recent_with_attachments(self, token_payload: dict[str, Any], lookback_days: int = 14) -> list[dict[str, Any]]:
        service = self._build_service(token_payload)

        after_ts = int((datetime.utcnow() - timedelta(days=lookback_days)).timestamp())
        query = f"has:attachment after:{after_ts}"
        list_response = self._execute_with_retry(
            lambda: service.users().messages().list(userId="me", q=query, maxResults=GMAIL_MAX_RESULTS)
        )
        message_ids = list_response.get("messages", []) or []

        supported_types = {"application/pdf", "image/png", "image/jpeg", "image/jpg", "application/vnd.ms-excel"}
        rows: list[dict[str, Any]] = []
        for m in message_ids:
            raw = self._execute_with_retry(
                lambda mid=m["id"]: service.users().messages().get(userId="me", id=mid, format="full")
            )
            payload = raw.get("payload", {})
            headers = {h["name"].lower(): h["value"] for h in payload.get("headers", [])}
            parts = payload.get("parts", []) or []
            attachments = []
            for part in parts:
                filename = part.get("filename") or ""
                mime_type = part.get("mimeType", "")
                body = part.get("body", {})
                if not filename or mime_type not in supported_types:
                    continue
                if body.get("attachmentId"):
                    att = self._execute_with_retry(
                        lambda mid=m["id"], aid=body["attachmentId"]: service.users()
                        .messages()
                        .attachments()
                        .get(userId="me", messageId=mid, id=aid)
                    )
                    content = base64.urlsafe_b64decode(att["data"].encode("utf-8"))
                    attachments.append({"filename": filename, "mime_type": mime_type, "content": content})

            if attachments:
                rows.append(
                    {
                        "gmail_id": raw["id"],
                        "sender": headers.get("from", ""),
                        "subject": headers.get("subject", ""),
                        "snippet": raw.get("snippet", "")[:500],
                        "body": self._decode_body(payload)[:5000],
                        "attachments": attachments,
                    }
                )
        return rows

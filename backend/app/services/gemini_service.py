import json
import asyncio
import re
import time
from typing import Any

import google.generativeai as genai

from app.config import settings
from app.prompts import DOCUMENT_EXTRACTION_PROMPT, VENDOR_EMAIL_CLASSIFICATION_PROMPT


class GeminiService:
    def __init__(self) -> None:
        genai.configure(api_key=settings.gemini_api_key)
        self.model = genai.GenerativeModel(settings.gemini_model)
        # Keep below free-tier bursts (5 req/min for gemini-2.5-flash in many projects).
        self.min_request_interval_s = 60.0 / max(settings.gemini_requests_per_minute, 1)
        self.max_retries = settings.gemini_max_retries
        self._last_request_at = 0.0

    async def _throttle(self) -> None:
        now = time.monotonic()
        wait = self.min_request_interval_s - (now - self._last_request_at)
        if wait > 0:
            await asyncio.sleep(wait)
        self._last_request_at = time.monotonic()

    def _retry_delay_from_error(self, error: Exception, attempt: int) -> float:
        msg = str(error)
        retry_match = re.search(r"retry in (\d+(?:\.\d+)?)s", msg, flags=re.IGNORECASE)
        if retry_match:
            return float(retry_match.group(1)) + 0.5
        # fallback exponential backoff
        return min(2**attempt, 30)

    async def _generate_with_retry(self, prompt: str) -> Any:
        for attempt in range(self.max_retries + 1):
            await self._throttle()
            try:
                return self.model.generate_content(prompt)
            except Exception as exc:
                if attempt >= self.max_retries:
                    raise
                await asyncio.sleep(self._retry_delay_from_error(exc, attempt))

    def _parse_json_with_retry(self, raw_text: str, fallback: dict[str, Any]) -> dict[str, Any]:
        text = raw_text.strip().removeprefix("```json").removesuffix("```").strip()
        try:
            return json.loads(text)
        except json.JSONDecodeError:
            try:
                start = text.index("{")
                end = text.rindex("}") + 1
                return json.loads(text[start:end])
            except Exception:
                return fallback

    async def classify_vendor_email(self, sender: str, subject: str, snippet: str) -> dict[str, Any]:
        prompt = (
            f"{VENDOR_EMAIL_CLASSIFICATION_PROMPT}\n\n"
            f"Sender: {sender}\nSubject: {subject}\nSnippet: {snippet}\n"
        )
        result = await self._generate_with_retry(prompt)
        fallback = {"is_vendor_related": False, "reason": "parse_failed", "document_hints": []}
        return self._parse_json_with_retry(result.text if result else "", fallback)

    async def extract_document(self, extracted_text: str) -> dict[str, Any]:
        prompt = f"{DOCUMENT_EXTRACTION_PROMPT}\n\nDocument text:\n{extracted_text[:15000]}"
        result = await self._generate_with_retry(prompt)
        fallback = {
            "document_type": "Unknown",
            "vendor_name": "",
            "expiration_date": None,
            "invoice_number": "",
            "total_amount": "",
            "confidence_score": 0.0,
            "summary": "Unable to confidently extract fields.",
        }
        return self._parse_json_with_retry(result.text if result else "", fallback)

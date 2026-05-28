from datetime import datetime, timezone
from typing import Any, Optional


def parse_expiration_date(value: Any) -> Optional[datetime]:
    """Convert Gemini date strings (YYYY-MM-DD) to timezone-aware datetimes."""
    if value is None:
        return None
    if isinstance(value, datetime):
        if value.tzinfo is None:
            return value.replace(tzinfo=timezone.utc)
        return value

    text = str(value).strip()
    if not text or text.lower() in {"null", "none", "n/a"}:
        return None

    try:
        if len(text) == 10:
            return datetime.fromisoformat(f"{text}T00:00:00+00:00")
        parsed = datetime.fromisoformat(text.replace("Z", "+00:00"))
        if parsed.tzinfo is None:
            return parsed.replace(tzinfo=timezone.utc)
        return parsed
    except ValueError:
        return None

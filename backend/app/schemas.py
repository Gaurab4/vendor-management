from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class GmailOAuthCallback(BaseModel):
    code: str


class GmailAuthResponse(BaseModel):
    auth_url: str


class SyncResponse(BaseModel):
    processed_emails: int
    processed_attachments: int
    skipped_emails: int


class DocumentExtraction(BaseModel):
    document_type: str = "Unknown"
    vendor_name: str = ""
    expiration_date: Optional[str] = None
    invoice_number: str = ""
    total_amount: str = ""
    confidence_score: float = Field(default=0.0, ge=0.0, le=1.0)
    summary: str = ""


class DocumentListItem(BaseModel):
    id: str
    vendor: Optional[str]
    type: str
    expiration: Optional[datetime]
    confidence: Optional[float]
    upload_date: datetime
    status: str
    file_url: str
    invoice_number: Optional[str]


class DashboardMetrics(BaseModel):
    total_vendors: int
    total_documents: int
    expiring_soon: int
    expired_docs: int
    recent_documents: list[DocumentListItem]

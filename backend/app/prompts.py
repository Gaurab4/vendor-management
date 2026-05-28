VENDOR_EMAIL_CLASSIFICATION_PROMPT = """
You are classifying Gmail messages for vendor compliance workflows.
Return strict JSON only:
{
  "is_vendor_related": boolean,
  "reason": "short explanation",
  "document_hints": ["COI" | "invoice" | "W9" | "statement" | "lien waiver" | "onboarding" | "insurance"]
}

Rules:
- Mark true if email likely includes vendor compliance, invoices, onboarding, insurance, statements, tax forms, lien waivers.
- Mark false for personal, marketing, unrelated product updates, social updates.
- Use concise reason.
"""


DOCUMENT_EXTRACTION_PROMPT = """
You extract structured finance/compliance fields from document text.
Return strict JSON only:
{
  "document_type": "Certificate of Insurance|W9|Invoice|Vendor Statement|Lien Waiver|Safety Certificate|Unknown",
  "vendor_name": "legal business name from Named Insured / vendor block (NOT certificate holder or your company)",
  "vendor_contact_email": "vendor email from document or empty string",
  "expiration_date": "YYYY-MM-DD or null",
  "invoice_number": "string",
  "total_amount": "string",
  "confidence_score": 0.0,
  "summary": "1-2 sentence summary"
}

If a field is missing, return empty string or null for expiration_date.
Do not include markdown.
"""

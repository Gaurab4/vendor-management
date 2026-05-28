# AI Vendor Compliance Inbox Copilot

Full-stack MVP that pulls vendor-related emails from Gmail, classifies and extracts data with Gemini, stores structured results in Supabase/Postgres, and surfaces everything in an operations dashboard.

## Stack

- Frontend: React (Vite + JSX), TailwindCSS, shadcn-inspired components
- Backend: FastAPI, Prisma ORM (Python client), Supabase Postgres/Storage
- AI: Gemini 2.5 Pro structured JSON outputs
- Email: Gmail API + OAuth
- OCR/Text: `pdf-parse` (frontend helper utility), `pypdf`, `pytesseract` fallback on backend

## Project Structure

```
vendor-management/
  backend/
    app/
      routes/
      services/
      main.py
      prompts.py
      schemas.py
      seed.py
    requirements.txt
  frontend/
    src/
      components/
      pages/
      lib/
      api/
  prisma/
    schema.prisma
  .env.example
```

## Quick Start

1. Create environment file:

```bash
cp .env.example .env
```

2. Backend setup:

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
prisma generate
uvicorn app.main:app --reload --port 8000
```

3. Frontend setup:

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on `http://localhost:5173`, backend on `http://localhost:8000`.

## Key API Endpoints

- `GET /api/auth/gmail/url` - OAuth URL for Gmail consent
- `POST /api/auth/gmail/callback` - Exchange auth code for token
- `POST /api/sync/gmail` - Trigger pull + classify + extract pipeline
- `GET /api/dashboard/metrics` - KPI cards
- `GET /api/documents` - List/filter documents
- `GET /api/vendors` - Vendor list + status counts
- `GET /api/vendors/{vendor_id}` - Vendor detail timeline
- `GET /api/flags` - Compliance flags
- `POST /api/documents/upload` - Manual upload fallback

## Clear database

To remove all vendors, documents, emails, and flags:

```bash
cd backend
python -m app.clear_data
```

## Notes

- This is a production-style MVP focused on workflow and realism.
- OAuth and Google API credentials must be configured in `.env`.
- For scanned docs, OCR fallback runs when PDF/image text is sparse.

# AI Vendor Compliance Inbox Copilot

Full-stack MVP that pulls vendor-related emails from Gmail, classifies and extracts data with Gemini, stores structured results in Supabase/Postgres, and surfaces everything in an operations dashboard.

## Stack

- Frontend: React (Vite + JSX), TailwindCSS, shadcn-inspired components
- Backend: FastAPI, Prisma ORM (Python client), Supabase Postgres/Storage
- AI: Gemini 2.5 Pro structured JSON outputs
- Email: Gmail API + OAuth
- OCR/Text: `pdf-parse` (frontend helper utility), `pypdf`, `pytesseract` fallback on backend

@AGENTS.md

# School Finance & Billing System

## Tech Stack
- Next.js 16 (App Router), TypeScript, Tailwind CSS v4, shadcn/ui
- Prisma ORM + PostgreSQL
- NextAuth v5 (credentials + Google OAuth)
- Tesseract.js (OCR), Twilio (WhatsApp), @react-pdf/renderer

## Key Paths
- `prisma/schema.prisma` — Database schema (20+ models)
- `src/lib/auth.ts` — NextAuth config
- `src/lib/prisma.ts` — DB client
- `src/lib/ocr.ts` — Bank slip OCR
- `src/lib/whatsapp.ts` — WhatsApp reminders
- `src/app/(dashboard)/` — Admin pages
- `src/app/(dashboard)/parent-portal/` — Parent pages
- `src/app/api/` — All API routes

## Roles
SUPER_ADMIN, SCHOOL_ADMIN, ACCOUNTANT, PARENT

## Fee Categories (fixed)
Tuition, Levy, Activities

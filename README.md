# Lyton Primary School — Finance & Billing System

A comprehensive school finance management system built for **Lyton Primary School, Harare, Zimbabwe**. Handles fee invoicing, bank slip OCR payments, receipt generation, arrears monitoring, and WhatsApp reminders.

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)
![Prisma](https://img.shields.io/badge/Prisma-7-2D3748?logo=prisma)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss)

## Features

### Core Modules
- **Invoice Management** — Bulk generate per grade/term, auto-numbered (LPS-INV-2026-00001), PDF download
- **Payment Processing with OCR** — Parents upload bank slips, Tesseract.js extracts amount/date/reference, accountant verifies
- **Receipt Generation** — Auto-created on payment verification, PDF download
- **Arrears Monitoring** — Real-time dashboard by grade, escalating WhatsApp reminders (Gentle / Firm / Final)
- **Finance Dashboard** — Stats, collection rates, recent payments, arrears breakdown with live data

### Authentication & Roles
| Role | Access | Login Method |
|------|--------|-------------|
| Super Admin | Full system access | Email/Password |
| School Admin | Management + reports | Email/Password |
| Accountant | Payments, invoices, receipts | Email/Password |
| Parent | View balances, upload slips, download receipts | Google OAuth |

### Additional Features
- Payment plans / installments
- Audit trail for all financial actions
- In-app notifications
- Excel/CSV report exports
- Mobile-responsive layout
- WhatsApp delivery tracking via Twilio webhooks

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 16 (App Router), TypeScript, Tailwind CSS v4, shadcn/ui |
| Backend | Next.js API Routes, Server Components |
| Database | PostgreSQL via Prisma ORM 7 |
| Auth | NextAuth.js v5 (Credentials + Google OAuth) |
| OCR | Tesseract.js |
| Messaging | Twilio WhatsApp API |
| PDF | @react-pdf/renderer |
| Charts | Recharts |
| Tables | TanStack Table |
| Validation | Zod |

## Getting Started

### Prerequisites
- **Node.js** >= 20.9.0
- **npm** >= 10
- No separate PostgreSQL or Docker needed — Prisma 7 includes a built-in dev server

### Installation

```bash
# Clone the repo
git clone https://github.com/magweregwede/school-finance.git
cd school-finance

# Install dependencies
npm install
```

### Environment Variables

Create a `.env` file in the project root:

```env
# Database — Prisma auto-generates this on `npx prisma dev`
DATABASE_URL="prisma+postgres://..."
DIRECT_DATABASE_URL="postgres://postgres:postgres@localhost:51214/template1?sslmode=disable"

# NextAuth
AUTH_SECRET="your-secret-key"
AUTH_URL="http://localhost:3000"

# Google OAuth (for parent accounts)
AUTH_GOOGLE_ID="your-google-client-id"
AUTH_GOOGLE_SECRET="your-google-client-secret"

# Twilio WhatsApp (optional)
TWILIO_ACCOUNT_SID=""
TWILIO_AUTH_TOKEN=""
TWILIO_WHATSAPP_FROM="whatsapp:+14155238886"

# App
NEXT_PUBLIC_APP_NAME="Lyton Primary School"
NEXT_PUBLIC_CURRENCY="USD"
```

### Running the App

You need **2 terminals**:

**Terminal 1 — Database:**
```bash
npx prisma dev
```
Wait until it shows ports 51213-51215 are ready.

**Terminal 2 — App:**
```bash
# Push schema to database
npx prisma db push

# Generate Prisma client
npx prisma generate

# Seed with mock data
npx prisma db seed

# Start dev server
npm run dev
```

Open **http://localhost:3000** in your browser.

### Login Credentials (Mock Data)

| Role | Email | Password |
|------|-------|----------|
| Headmaster | `headmaster@lytonprimary.ac.zw` | `admin123` |
| School Admin | `admin@lytonprimary.ac.zw` | `admin123` |
| Accountant | `accounts@lytonprimary.ac.zw` | `admin123` |
| Parent | `t.mukandi@gmail.com` | `parent123` |

### Useful Commands

| Command | Description |
|---------|-------------|
| `npx prisma dev` | Start local PostgreSQL |
| `npx prisma dev --detach` | Start DB in background |
| `npx prisma dev status` | Check DB server status |
| `npx prisma db push` | Push schema changes |
| `npx prisma db seed` | Seed/re-seed database |
| `npx prisma generate` | Regenerate Prisma client |
| `npx prisma studio` | Visual DB browser |
| `npm run dev` | Start Next.js dev server |
| `npm run build` | Production build |

## Project Structure

```
src/
├── app/
│   ├── (auth)/              # Login, register pages
│   ├── (dashboard)/         # Admin/staff pages
│   │   ├── dashboard/       # Finance overview with live stats
│   │   ├── students/        # Student CRUD
│   │   ├── fee-structures/  # Fee management per grade/term
│   │   ├── invoices/        # Invoice list, bulk generation, PDF
│   │   ├── payments/        # Verification queue, OCR, upload
│   │   ├── receipts/        # Receipt list + PDF
│   │   ├── arrears/         # Arrears dashboard + reminders
│   │   ├── reports/         # Collections, trends, Excel export
│   │   ├── settings/        # School config, academic years
│   │   └── parent-portal/   # Parent-facing pages
│   └── api/                 # All API routes
├── components/
│   ├── ui/                  # shadcn/ui components
│   └── layout/              # Sidebar, topbar
├── lib/
│   ├── prisma.ts            # DB client (PrismaPg adapter)
│   ├── auth.ts              # NextAuth v5 config
│   ├── ocr.ts               # Tesseract.js bank slip scanner
│   ├── whatsapp.ts          # Twilio WhatsApp client
│   ├── validators.ts        # Zod schemas
│   └── utils.ts             # Helpers (currency, dates, refs)
├── types/                   # TypeScript interfaces
└── middleware.ts             # Auth + role-based route protection

prisma/
├── schema.prisma            # 20+ models (full schema)
└── seed.ts                  # Lyton Primary mock data
```

## Database Schema

20+ models covering:
- **Auth**: User, Account, Session, VerificationToken
- **Academic**: AcademicYear, Term, Grade
- **People**: Parent, Student, StudentParent (M:M)
- **Fees**: FeeCategory (Tuition/Levy/Activities), FeeStructure, FeeItem
- **Invoices**: Invoice, InvoiceItem
- **Payments**: Payment (with OCR fields), Receipt
- **Plans**: PaymentPlan, PaymentPlanInstallment
- **Reminders**: ReminderTemplate, ReminderSchedule, ReminderLog
- **System**: AuditLog, Notification, SchoolSettings

## Mock Data

The seed populates realistic data for Lyton Primary School:
- **9 grades** — ECD A, ECD B, Grade 1-7
- **35 students** with Zimbabwean names
- **20 parent families** (some with siblings)
- **Fee structures** — $120-$300/term depending on grade
- **35 invoices** with 7 payment scenarios:
  - Fully paid, partial payment, pending OCR verification, overdue, rejected slip, unpaid
- **WhatsApp reminder templates** in Shona-English
- **Audit trail** and notifications

## License

MIT

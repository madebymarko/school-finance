# School Finance

[![CI](https://github.com/madebymarko/school-finance/actions/workflows/ci.yml/badge.svg)](https://github.com/madebymarko/school-finance/actions/workflows/ci.yml)

Fee management for a primary school. Staff raise invoices, parents upload a photo of a bank slip, OCR reads the
amount, date and reference, and an accountant checks the result before a receipt is issued.

**[Live demo](https://school-finance-nu.vercel.app)** · sign in as `accounts@lytonprimary.ac.zw` with `admin123`

It is a prototype modelled on Lyton Primary School in Harare. All families, students and payments are invented.

![Finance dashboard with collection rate and arrears](docs/screenshots/dashboard.png)

## What it does

- **Invoices:** generate for a whole grade and term, numbered automatically, with PDF download.
- **Bank slip payments:** Tesseract.js reads the slip; nothing counts as paid until a person verifies it.
- **Receipts** are created when a payment is verified.
- **Arrears** by grade, with WhatsApp reminders in three tones.
- **Reports:** collections and trends, with Excel export, and an audit trail of financial actions.
- **Parent portal:** parents see only their own children's invoices, payments and receipts.

| Payments | Arrears |
|---|---|
| ![Payment list with verification status](docs/screenshots/payments.png) | ![Arrears by grade](docs/screenshots/arrears.png) |

## How it works

```mermaid
sequenceDiagram
  actor P as Parent
  participant A as Next.js app
  participant O as Tesseract.js
  participant D as PostgreSQL
  actor F as Accountant
  P->>A: Upload slip photo
  A->>A: Check file type, size and that the child is theirs
  A->>O: Read the text
  O-->>A: Amount, date, reference, confidence
  A->>D: Save payment as PENDING
  F->>A: Compare with the slip, then verify or reject
  A->>D: Update the invoice and create the receipt
```

TypeScript · Next.js 16 · Prisma 7 · PostgreSQL · NextAuth v5 · Tesseract.js · Twilio · Tailwind CSS · Vitest

```
src/app/(auth)/          sign-in and staff registration
src/app/(dashboard)/     staff pages and the parent portal
src/app/api/             API routes
src/lib/access.ts        who can create accounts, cron secret, upload rules
src/lib/student-scope.ts limits parents to their own children
src/lib/ocr.ts           reads bank slips
prisma/                  schema and demo data
tests/                   unit and route tests
```

## Run it locally

You need Node.js 24. Prisma can run a local database for you; any PostgreSQL also works.

```bash
git clone https://github.com/madebymarko/school-finance.git
cd school-finance
npm ci
cp .env.example .env       # set AUTH_SECRET and DATABASE_URL
npx prisma dev             # optional: a local database; keep it open and copy its URL
```

In a second terminal:

```bash
npx prisma generate
npx prisma db push
npx prisma db seed         # demo data; replaces what is in the database
npm run dev                # http://localhost:3000
```

| Role | Email | Password |
|---|---|---|
| Super admin | `headmaster@lytonprimary.ac.zw` | `admin123` |
| School admin | `admin@lytonprimary.ac.zw` | `admin123` |
| Accountant | `accounts@lytonprimary.ac.zw` | `admin123` |
| Parent | `t.mukandi@example.com` | `parent123` |

These are demo accounts. Never seed a real deployment with them.

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `AUTH_SECRET` | Signs sessions |
| `CRON_SECRET` | Protects `/api/cron/*`. Send it as `Authorization: Bearer <secret>`. Blank refuses every call |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | Optional Google sign-in |
| `TWILIO_*` | Optional WhatsApp reminders |

## Access rules

- Only a signed-in administrator can create staff accounts. The first one comes from the seed.
- A user's role is always read from the database, never from the browser.
- Uploads must be images within the size limit, and are saved under random names.

## Tests

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

Tests cover the access rules above and how slips are read.

## Limits

- Slips are saved to local disk, so uploads are not kept on the live demo. Hosting without permanent storage needs an object store such as S3.
- The `xlsx` export library has a known advisory with no fix on npm. The app only writes files with it and never opens one.
- OCR quality depends on the photo, which is why a person verifies every payment.

## Contributing and licence

Please open an issue and wait for a reply before starting work: see [CONTRIBUTING.md](CONTRIBUTING.md).
The code is source-available under [PolyForm Noncommercial 1.0.0](LICENSE.md). Commercial use needs my
written agreement.

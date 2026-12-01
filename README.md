# Student Org Organizer — Secure Project, Partnership, and Institutional Repository Management System

**Student Org Organizer** is a full-stack operations, external relations, and governance platform designed for student organizations across UP Diliman and the broader UP System. It replaces fragmented Messenger threads, unindexed Google Docs, and uncontrolled Google Drive shares with a single, auditable institutional workspace.

## Core Objectives & Implemented Capabilities

1. **Centralize Project & Event Operations (`/projects`, `/projects/[id]`)**
   - Unified workspaces for every student organization event or initiative, consolidating task assignments, priorities, deadlines, PHP budget allocation/spending progress, linked sponsors, and project files.
2. **Track Partnerships & Sponsorships Across Terms (`/partnerships`, `/partnerships/[id]`)**
   - Searchable corporate partner CRM preserving institutional memory across academic years—logging previous point persons (including offboarded past officers), negotiation stages, pledged amounts, deliverables, and linked MOAs.
3. **Enforce Granular Access Control & Automated Offboarding (`/repositories`, `/governance`)**
   - Server-enforced RBAC across three document tiers: `ORG_WIDE`, `DEPARTMENT_ONLY`, and `EXEC_ONLY`.
   - Signed HMAC-SHA256 HTTP-only session cookies re-validate `User.status === "ACTIVE"` on every request. Offboarding an individual or batch-offboarding a past term immediately revokes access—even for already-issued cookies—and logs blocked attempts (`DOC_ACCESS_DENIED`, `OFFBOARDED_LOGIN_BLOCKED`) in the audit log.
4. **Standardize Departmental Repositories & Turnover (`/repositories`, `/turnover`)**
   - Per-committee file repositories (`Executive Board`, `Externals & Partnerships`, `Projects & Events`, `Finance & Logistics`, `Creatives & Publicity`) paired with structured officer turnover packets, interactive handover checklists, and incoming officer acknowledgment workflows.

## Tech Stack

- **Framework:** Next.js 15 (App Router), React 19, TypeScript
- **Styling:** Tailwind CSS v4 (UP Maroon `#7B1113` & UP Forest Green `#014421` institutional theme)
- **Database:** PostgreSQL (Neon Postgres on Vercel) with Prisma ORM (`@prisma/client` v6)
- **File Storage:** Private Vercel Blob (`@vercel/blob`) in production; local `storage/uploads/` fallback for local dev
- **Validation & Auth:** Zod, `bcryptjs`, HMAC-SHA256 signed HTTP-only cookies

## Setup & Local Development

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your PostgreSQL connection string and a strong `SESSION_SECRET` (minimum 16 characters):

```bash
cp .env.example .env
```

Required variables in `.env`:

| Variable | Description | Example |
| :--- | :--- | :--- |
| `DATABASE_URL` | PostgreSQL connection string (e.g. Neon or local Postgres) | `"postgresql://user:password@localhost:5432/student_org_organizer"` |
| `SESSION_SECRET` | Secret key (16+ chars) for signing session cookies | `"replace-with-a-long-random-secret"` |
| `BLOB_READ_WRITE_TOKEN` | Optional locally; required on Vercel for private document storage | `""` |

### 3. Initialize Database & Seed Sample Data

```bash
npx prisma generate
npx prisma db push
npx tsx prisma/seed.ts
```

*(Shortcut: `npm run db:setup`)*

### 4. Start the Application

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Seeded Demo Accounts

All seeded accounts share the password **`sam-up-2026`** (also available as one-click quick-fill cards on `/login`):

| Email | Name | Role | Department | Status | Purpose |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `exec@up.edu.ph` | Maria Clara Santos | `EXEC_ADMIN` | Executive Board | `ACTIVE` | Full access, `EXEC_ONLY` docs, member offboarding |
| `externals.head@up.edu.ph` | Jose Miguel Reyes | `DEPT_HEAD` | Externals & Partnerships | `ACTIVE` | Externals MOAs + `ORG_WIDE` docs |
| `projects.member@up.edu.ph` | Ana Patricia Cruz | `MEMBER` | Projects & Events | `ACTIVE` | Projects docs + `ORG_WIDE` docs (blocked from Externals/Exec) |
| `finance.head@up.edu.ph` | Carlo Mendoza | `DEPT_HEAD` | Finance & Logistics | `ACTIVE` | Finance ledgers + `ORG_WIDE` docs |
| `creatives.officer@up.edu.ph` | Bianca Villanueva | `OFFICER` | Creatives & Publicity | `ACTIVE` | Creatives docs + `ORG_WIDE` docs |
| `alumni.prev@up.edu.ph` | Rafael Bautista | `OFFICER` | Externals (AY 2024-2025) | `OFFBOARDED` | Demonstrates immediate login & access revocation (`HTTP 403`) |

## Available Scripts

- `npm run dev` — Start development server
- `npm run build` — Production build + TypeScript & ESLint checks
- `npm run start` — Serve production build
- `npm run db:setup` — Generate Prisma client, push schema, and seed PostgreSQL database

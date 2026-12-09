# Quickstart Validation Guide: PRESTON MVP v1

**Feature**: `001-preston-mvp-v1`  
**Stack**: Next.js App Router, TypeScript, Tailwind CSS, PostgreSQL, Prisma, Vitest

## Prerequisites

- Node.js 20 LTS+
- PostgreSQL 16+ running locally or via Docker
- Environment variables configured in `.env`:
  - `DATABASE_URL="postgresql://postgres:postgres@localhost:5432/preston_dev?schema=public"`
  - `JWT_SECRET="<min-32-char-secret>"`
  - `STORAGE_ROOT="./storage"`
  - `STORAGE_PROVIDER="LOCAL"`

## Setup & Seed

```bash
npm install
npx prisma migrate dev
npx prisma db seed
npm run dev
```

Default seeded accounts (dev/staging only):
- `ADMIN`, `HR_MANAGER`, `HRD`, and `MENTOR` accounts created via `prisma/seed.ts`
- `GSI_REGULER` active track seeded in `program_tracks` (`MBKM` & `KEMNAKER` seeded inactive)

## End-to-End Validation Scenarios

1. **Gatekeeper & Relational Flow (`C1` -> `SO1` -> `PKWT/KONTRAK`)**:
   - Sign in as `HRD`, create a candidate via `POST /api/v1/candidates` (auto-creates `C1`).
   - Verify a `DITOLAK` decision on `POST /api/v1/offering-letters` returns `422`.
   - Set a second candidate's `C1` decision to `DITERIMA` via `PATCH /api/v1/interviews/{id}/decision` -> verify `INTERN` account is auto-provisioned and `INTERVIEW_DECIDED` appears in `audit_events`.
   - Create `SO1` (`POST /api/v1/offering-letters`) -> verify candidate, mentor, compensation, and working hours auto-populate.

2. **Tiered Approval, Immutability Lock & Revision Loop**:
   - Submit `SO1` (`POST /api/v1/offering-letters/{id}/submit`).
   - Sign in as `HR_MANAGER`, reject without `notes` -> verify `400`. Reject with `notes` -> verify status becomes `REVISION_NEEDED`.
   - Sign in as `HRD`, edit and resubmit `SO1`, then approve as `HR_MANAGER` -> verify status `LOCKED`, `is_locked = true`, PDF saved to `/storage/{YYYY}/{MM}/SO1-*.pdf`, and `OL_APPROVED` / `OL_LOCKED` recorded in `audit_events`.
   - Attempt `PATCH /api/v1/offering-letters/{id}` as `HRD`, `HR_MANAGER`, and `ADMIN` -> verify every request returns `403` or `409`.

3. **Standalone Signing & Print Modes**:
   - Download `SO1` PDF (`GET /api/v1/offering-letters/{id}/pdf`) and open print preview in standard and ink-saving black-and-white (`polosan`) modes.
   - Upload a non-PDF or `>10MB` file to `POST /api/v1/offering-letters/{id}/signature` -> verify `400`.
   - Upload a valid signed PDF as `INTERN` -> verify `PENDING_SIGNATURE_VERIFICATION`, then confirm as `HRD` (`POST /api/v1/offering-letters/{id}/signature/verify`) -> verify `SIGNED`.
   - Generate `PKWT/KONTRAK` (`POST /api/v1/contracts`) and repeat approval, lock, and signing -> verify `interns.status` becomes `ACTIVE`.

4. **Automated Test Suite**:
   ```bash
   npm test
   ```
   Verifies `C1` -> `SO1` -> `Kontrak` relational flow, post-approval `403`/`409` lock enforcement, RBAC matrix, and `StorageAdapter` mock substitution.

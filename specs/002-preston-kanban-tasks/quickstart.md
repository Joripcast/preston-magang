# Quickstart Validation Guide: Kanban Board & Task Management (002)

**Feature**: `002-preston-kanban-tasks`  
**Stack**: Next.js 15 App Router, React 19, TypeScript, Tailwind CSS v4, PostgreSQL + Prisma, Vitest

## Setup & Migration

```bash
npx prisma migrate dev --name add_kanban_tasks
npm run db:seed
npm run dev
```

## End-to-End Validation Scenarios

1. **Ad-Hoc Gatekeeper Flow (`EMPLOYEE` -> `MENTOR` -> `INTERN`)**:
   - Sign in as seeded `EMPLOYEE` -> submit an ad-hoc task via `POST /api/tasks` -> verify `isAdHoc = true`, `status = PENDING_VALIDATION`, and `TASK_AD_HOC_REQUESTED` in `audit_events`.
   - Sign in as `INTERN` -> attempt `PATCH /api/tasks/{id}` to `IN_PROGRESS` -> verify `422 AD_HOC_VALIDATION_REQUIRED`.
   - Sign in as wrong `MENTOR` -> attempt `POST /api/tasks/{id}/validate` -> verify `403`.
   - Sign in as assigned `MENTOR` -> reject without notes (`400`), or approve (`TODO` + `TASK_AD_HOC_VALIDATED`).
   - Sign in as `INTERN` -> drag/move task from `TODO` -> `IN_PROGRESS` -> `IN_REVIEW` (`TASK_STATUS_CHANGED`).

2. **HEX Color-Coding & WCAG Contrast**:
   - Submit invalid HEX (`#123`) -> verify `400`.
   - Submit `#FEF08A` (light yellow) and `#1E3A8A` (dark blue) -> verify readable contrast badge text in both Light Mode and Night-Comfort Dark Mode.

3. **PDF Export & Mode Polosan**:
   - Download `GET /api/tasks/export/pdf?internId=...` -> verify PDF stream (`200`).
   - Open `/print/tasks/[internId]` and toggle **Mode Polosan** -> verify monochrome borders and badges without heavy color fills.

4. **Automated Tests**:
   ```bash
   npm run typecheck
   npm test
   ```

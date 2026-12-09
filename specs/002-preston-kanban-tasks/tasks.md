# Tasks: Kanban Board & Task Management Module ("Oper Balok")

**Input**: Design documents from `/specs/002-preston-kanban-tasks/`  
**Prerequisites**: [plan.md](file:///e:/Kodingan/preston-magang/specs/002-preston-kanban-tasks/plan.md), [spec.md](file:///e:/Kodingan/preston-magang/specs/002-preston-kanban-tasks/spec.md), [data-model.md](file:///e:/Kodingan/preston-magang/specs/002-preston-kanban-tasks/data-model.md), [openapi.yaml](file:///e:/Kodingan/preston-magang/specs/002-preston-kanban-tasks/contracts/openapi.yaml)

**Tests**: Vitest unit & integration tests are included per `spec.md` `SC-005` (RBAC boundaries, Mentor ad-hoc gatekeeper, `#RRGGBB` HEX validation, and `audit_events` atomicity).

---

## Phase 1: Schema, Seed & Validation Foundation

**Purpose**: Extend PostgreSQL/Prisma schema, seed `EMPLOYEE` & Kanban dummy tasks, and create shared validators & WCAG contrast utilities.

- [x] T001 Extend `prisma/schema.prisma` with `Role.EMPLOYEE`, `TaskStatus`, `TaskPriority`, `AuditEventType` task events (`TASK_CREATED`, `TASK_AD_HOC_REQUESTED`, `TASK_AD_HOC_VALIDATED`, `TASK_AD_HOC_REJECTED`, `TASK_STATUS_CHANGED`), and full `Task` model (`tasks.code`, `tasks.intern_id`, `tasks.mentor_id`, `tasks.created_by`, `tasks.title`, `tasks.category`, `tasks.status`, `tasks.priority`, `tasks.color_hex`, `tasks.is_ad_hoc`, `tasks.rejection_notes`, `tasks.progress_notes`, `tasks.due_date`, `tasks.estimated_hours`, `tasks.actual_hours`, `tasks.validated_by`, `tasks.validated_at` per `data-model.md`), then run `prisma migrate dev`
- [x] T002 Update `prisma/seed.ts` to seed `EMPLOYEE` user (`employee.ops@gsi.co.id`) and varied standard + `is_ad_hoc` tasks (`PENDING_VALIDATION`, `BACKLOG`, `TODO`, `IN_PROGRESS`, `IN_REVIEW`, `DONE`) across interns
- [x] T003 [P] Create Zod validation schemas (`taskCreateSchema`, `taskUpdateSchema`, `taskStatusSchema`, `taskValidateSchema`, strict `^#[0-9A-Fa-f]{6}$` HEX check for `tasks.color_hex`, mandatory `tasks.rejection_notes` on reject per `data-model.md`) in `src/lib/validators/tasks.ts`
- [x] T004 [P] Implement WCAG relative-luminance contrast helper (`getContrastTextColor`, `isValidHex`) in `src/lib/color-contrast.ts`

---

## Phase 2: User Story 1 & 2 - Interactive Kanban Board, CRUD & HEX Color-Coding (Priority: P1) 🎯 MVP

**Goal**: Deliver isolated `TaskService` CRUD + status transitions, `audit_events` outbox writes, REST routes, and the TasteSkill-crafted Kanban UI ("Oper Balok") with drag-and-drop, keyboard quick-actions, List/Timeline toggle, and `#RRGGBB` HEX contrast preview.

**Independent Test**: Create/edit/delete tasks with `#RRGGBB` HEX colors, transition across `BACKLOG -> TODO -> IN_PROGRESS -> IN_REVIEW -> DONE`, toggle List/Timeline view, and filter/sort by intern, mentor, division, priority, `is_ad_hoc`, and due date.

### Implementation

- [x] T005 [US1] Implement `TaskService` (`listTasks`, `getTaskById`, `createTask`, `updateTask`, `transitionStatus`, `deleteTask`) with `TSK-YYYY-NNNN` code generation and atomic `audit_events` writes (`TASK_CREATED`, `TASK_STATUS_CHANGED`) in `src/services/task-service.ts`
- [x] T006 [P] [US1] Implement `GET/POST /api/tasks` Route Handler in `src/app/api/tasks/route.ts`
- [x] T007 [P] [US1] Implement `GET/PATCH/DELETE /api/tasks/[id]` and `PATCH /api/tasks/[id]/status` Route Handlers in `src/app/api/tasks/[id]/route.ts` and `src/app/api/tasks/[id]/status/route.ts`
- [x] T008 [P] [US2] Build `TaskCard` component (RAHMA v1.0 `rounded-[15px]`, `10px` left-edge HEX accent strip, automatic WCAG contrast category pill, `AD-HOC` & `PENDING_VALIDATION` badges, keyboard quick-move controls) in `src/components/kanban/TaskCard.tsx`
- [x] T009 [US1] Build `KanbanBoard` (5 columns + `PENDING_VALIDATION` staging lane, HTML5 drag-and-drop, Search/Filter/Sort toolbar, List/Timeline view toggle) in `src/components/kanban/KanbanBoard.tsx`
- [x] T010 [US2] Build slide-over `TaskDrawer` (create/edit form with `#RRGGBB` HEX color picker & live Light/Dark contrast preview, detail view, progress notes, and `audit_events` timeline) in `src/components/kanban/TaskDrawer.tsx`
- [x] T011 [US1] Create `/tasks` dashboard page and add role-aware navigation link in `src/app/(dashboard)/tasks/page.tsx` and `src/components/AppShell.tsx`

---

## Phase 3: User Story 3 - Cross-Division Ad-Hoc Delegation & Mentor Gatekeeper (Priority: P1)

**Goal**: Enable `EMPLOYEE` to submit `is_ad_hoc = true` tasks into `PENDING_VALIDATION` and enforce exclusive assigned-`MENTOR` validation (`APPROVE` -> `TODO` or `REJECT` with mandatory `rejection_notes`).

**Independent Test**: `EMPLOYEE` submits ad-hoc task (`PENDING_VALIDATION`), `INTERN` is blocked from moving it to `IN_PROGRESS` (`422`), wrong `MENTOR` receives `403`, assigned `MENTOR` rejects without notes (`400`) or approves (`TODO` + `TASK_AD_HOC_VALIDATED`).

- [x] T012 [US3] Add `validateAdHocTask` and `PENDING_VALIDATION` gatekeeper guard (`422 AD_HOC_VALIDATION_REQUIRED`, `TASK_AD_HOC_REQUESTED`, `TASK_AD_HOC_VALIDATED`, `TASK_AD_HOC_REJECTED`) to `src/services/task-service.ts`
- [x] T013 [US3] Implement `POST /api/tasks/[id]/validate` Route Handler in `src/app/api/tasks/[id]/validate/route.ts`
- [x] T014 [US3] Add `EMPLOYEE` ad-hoc request submission & tracking UI and `MENTOR` approve/reject modal (requiring `rejection_notes`) inside `src/components/kanban/TaskDrawer.tsx` and `src/app/(dashboard)/tasks/page.tsx`

---

## Phase 4: User Story 4 - RBAC & Workload Distribution Summary (Priority: P2)

**Goal**: Enforce 6-role RBAC across all `/api/tasks/**` endpoints and provide `HRD` / `HR_MANAGER` Workload Distribution summary across mentors and interns.

**Independent Test**: Verify `INTERN` sees only own board and gets `403` on delete/other boards; `EMPLOYEE` sees only submitted ad-hoc tasks; `HRD`/`HR_MANAGER` view workload distribution via `GET /api/tasks/workload`.

- [x] T015 [P] [US4] Implement `TaskService.getWorkloadSummary` and `GET /api/tasks/workload` Route Handler in `src/services/task-service.ts` and `src/app/api/tasks/workload/route.ts`
- [x] T016 [US4] Build `WorkloadSummary` component (RAHMA v1.0 progress bars & mentor/intern load cards) integrated into `src/components/kanban/WorkloadSummary.tsx` and `src/app/(dashboard)/tasks/page.tsx`

---

## Phase 5: User Story 5 - PDF Export & Ink-Saving Print ("Mode Polosan") (Priority: P2)

**Goal**: Export intern Kanban activity reports to PDF via `@react-pdf/renderer` and provide `@media print` view with toggleable monochrome "Mode Polosan".

**Independent Test**: `GET /api/tasks/export-pdf?internId=...` returns valid PDF; `/print/tasks/[internId]` toggles "Mode Polosan" stripping heavy HEX fills to crisp monochrome borders.

- [x] T017 [P] [US5] Implement `@react-pdf/renderer` Kanban activity report template and `GET /api/tasks/export-pdf` Route Handler in `src/server/pdf/kanban-report.pdf.tsx` and `src/app/api/tasks/export-pdf/route.ts`
- [x] T018 [US5] Build `/print/tasks/[internId]` print sheet with `@media print` and toggleable "Mode Polosan" (`data-print-mode="bw-eco"`) in `src/app/print/tasks/[internId]/page.tsx`

---

## Phase 6: Automated Tests & Final Verification

**Purpose**: Verify RBAC boundaries, Mentor ad-hoc gatekeeper, HEX validation, `audit_events` atomicity, TypeScript, and zero regression in v1 tests.

- [x] T019 [P] Write unit tests for `#RRGGBB` HEX validation and WCAG contrast calculation in `tests/unit/hex-contrast.test.ts`
- [x] T020 [P] Write integration tests for 6-role RBAC, `EMPLOYEE` ad-hoc `PENDING_VALIDATION` gatekeeper, `MENTOR` validation/rejection, and `audit_events` atomicity in `tests/integration/kanban-tasks.test.ts`
- [x] T021 Run `npm run typecheck` and `npm test` to confirm all v1 + v2 tests pass cleanly

# Technical Research & Decisions: Kanban Board & Task Management (002)

**Feature**: `002-preston-kanban-tasks`  
**Date**: 2026-11-29  
**Stack**: Next.js 15 App Router, React 19, TypeScript, Tailwind CSS v4, PostgreSQL 16 + Prisma ORM

## Summary of Technical Decisions

### 1. Decoupled Module Boundaries (`src/services/task-service.ts` & `src/app/api/tasks/**`)
- **Decision**: Place all Kanban & Task domain logic in `src/services/task-service.ts` and expose REST endpoints under `src/app/api/tasks/**` (plus `src/app/(dashboard)/tasks/page.tsx` and `src/app/print/tasks/[internId]/page.tsx`), without modifying `src/server/services/offering-letter.service.ts` or `src/server/services/contract.service.ts`.
- **Rationale**: Preserves strict decoupling from the core Contract Engine (`C1` -> `SO1` -> `PKWT/KONTRAK`) and its `LOCKED` immutability guarantees.

### 2. Native HTML5 Drag-and-Drop + Accessible Keyboard/Quick-Action Transitions
- **Decision**: Implement Kanban drag-and-drop using React 19 + native HTML5 Drag-and-Drop (`draggable`, `onDragStart`, `onDragOver`, `onDrop`) paired with accessible keyboard/quick-action status controls (`Move Left / Move Right / Select Status`) and optimistic UI updates with rollback on API `403`/`409`/`422`.
- **Rationale**: Zero external DnD library dependency bloat, React 19 compatibility out of the box, full keyboard accessibility, and clean tactile micro-interactions (`active:scale-[0.98]`, subtle drop-zone highlight).

### 3. WCAG Relative Luminance Contrast Calculator for Custom `#RRGGBB` HEX Colors
- **Decision**: Implement a pure utility `getContrastTextColor(hex: string): "#0F172A" | "#F8FAFC"` using WCAG 2.1 relative luminance ($L = 0.2126 R + 0.7152 G + 0.0722 B$ after sRGB linearization). Use the custom `#RRGGBB` color on a `10px` left-edge accent strip on task cards and on category/color pills with computed `#0F172A` or `#F8FAFC` foreground text.
- **Rationale**: Prevents unreadable light-on-light or dark-on-dark badges in both Light Mode and Night-Comfort Dark Mode while avoiding garish full-card neon fills.

### 4. Task Code Generation & Audit Outbox
- **Decision**: Generate sequential collision-free task codes (`TSK-YYYY-NNNN`) inside `prisma.$transaction` alongside atomic `audit_events` writes (`TASK_CREATED`, `TASK_AD_HOC_REQUESTED`, `TASK_AD_HOC_VALIDATED`, `TASK_AD_HOC_REJECTED`, `TASK_STATUS_CHANGED`).
- **Rationale**: Reuses PRESTON's established transactional Outbox Pattern (Constitution Principle III).

### 5. Kanban Activity PDF & "Mode Polosan" Print
- **Decision**: Render intern Kanban activity reports via `@react-pdf/renderer` (`GET /api/tasks/export/pdf?internId=...`) and provide `/print/tasks/[internId]` with `@media print` and `data-print-mode="bw-eco"` ("Mode Polosan") stripping all HEX fills to crisp monochrome borders and badges.
- **Rationale**: Consistent with v1's standalone PDF & ink-saving print architecture.

# Data Model: Kanban Board & Task Management (002)

**Feature**: `002-preston-kanban-tasks`  
**Database**: PostgreSQL 16 + Prisma ORM (Extends v1 `prisma/schema.prisma`)

## Schema Extensions

### 1. Enum Extensions
- **`Role`** (add `EMPLOYEE`):
  `HRD` | `HR_MANAGER` | `MENTOR` | `INTERN` | `EMPLOYEE` | `ADMIN`
- **`TaskStatus`** (new enum):
  `PENDING_VALIDATION` | `BACKLOG` | `TODO` | `IN_PROGRESS` | `IN_REVIEW` | `DONE` | `REJECTED`
- **`TaskPriority`** (new enum):
  `LOW` | `MEDIUM` | `HIGH` | `URGENT`
- **`AuditEventType`** (add 5 task events):
  `TASK_CREATED` | `TASK_AD_HOC_REQUESTED` | `TASK_AD_HOC_VALIDATED` | `TASK_AD_HOC_REJECTED` | `TASK_STATUS_CHANGED`

### 2. `tasks` Table (Extended from Phase 2 Hook)
- `id`: `UUID` (PK)
- `code`: `VARCHAR(30)` (UNIQUE, NOT NULL — e.g., `TSK-2026-0001`)
- `intern_id`: `UUID` (FK -> `interns.id`, NOT NULL)
- `mentor_id`: `UUID` (FK -> `users.id`, NOT NULL)
- `created_by`: `UUID` (FK -> `users.id`, NOT NULL)
- `title`: `VARCHAR(255)` (NOT NULL)
- `description`: `TEXT` (NULLABLE)
- `category`: `VARCHAR(80)` (DEFAULT `'General'`, NOT NULL)
- `status`: `TaskStatus` (DEFAULT `'TODO'`, NOT NULL)
- `priority`: `TaskPriority` (DEFAULT `'MEDIUM'`, NOT NULL)
- `color_hex`: `VARCHAR(7)` (DEFAULT `'#007BC8'`, NOT NULL — validated `^#[0-9A-Fa-f]{6}$`)
- `is_ad_hoc`: `BOOLEAN` (DEFAULT `false`, NOT NULL)
- `rejection_notes`: `TEXT` (NULLABLE — mandatory when `status = 'REJECTED'`)
- `progress_notes`: `TEXT` (NULLABLE — intern deliverable notes / URLs)
- `due_date`: `TIMESTAMPTZ` (NULLABLE)
- `estimated_hours`: `DECIMAL(6, 2)` (NULLABLE — Phase 2 Odoo hook)
- `actual_hours`: `DECIMAL(6, 2)` (NULLABLE — Phase 2 Odoo hook)
- `validated_by`: `UUID` (FK -> `users.id`, NULLABLE)
- `validated_at`: `TIMESTAMPTZ` (NULLABLE)
- `created_at`, `updated_at`: `TIMESTAMPTZ`

Indexes: `@@index([internId, status])`, `@@index([mentorId])`, `@@index([createdBy])`.

---

## Task State Machine

```mermaid
stateDiagram-v2
    [*] --> BACKLOG: MENTOR/HRD creates
    [*] --> TODO: MENTOR/HRD creates
    [*] --> PENDING_VALIDATION: EMPLOYEE submits (is_ad_hoc=true)
    PENDING_VALIDATION --> TODO: Assigned MENTOR approves (TASK_AD_HOC_VALIDATED)
    PENDING_VALIDATION --> REJECTED: Assigned MENTOR rejects with notes (TASK_AD_HOC_REJECTED)
    BACKLOG --> TODO: Status change
    TODO --> IN_PROGRESS: Validated task started
    IN_PROGRESS --> IN_REVIEW: Deliverable submitted
    IN_REVIEW --> DONE: MENTOR/HRD completes
    IN_REVIEW --> IN_PROGRESS: Needs rework
```

**Gatekeeper Invariant**: Any transition from `PENDING_VALIDATION` to `IN_PROGRESS`, `IN_REVIEW`, or `DONE` without `MENTOR` validation is rejected (`422 AD_HOC_VALIDATION_REQUIRED`).

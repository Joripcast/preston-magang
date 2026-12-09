# Feature Specification: Kanban Board & Task Management Module ("Oper Balok")

**Feature Branch**: `002-preston-kanban-tasks`  
**Created**: 2026-11-29  
**Status**: Draft  
**Organization**: PT Global Service Indonesia (GSI - Digital Solution / HRD)  
**Input**: User description: "Add the Kanban Board & Task Management Module (002-preston-kanban-tasks) as a decoupled extension to PRESTON MVP v1."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Interactive Kanban Board ("Oper Balok") & Task CRUD (Priority: P1)

As a `MENTOR`, `HRD`, or `INTERN`, I want an interactive Kanban board with `BACKLOG`, `TODO`, `IN_PROGRESS`, `IN_REVIEW`, and `DONE` columns (plus an optional List/Timeline toggle and Search/Filter/Sort toolbar), so that internship tasks can be created, organized, and moved smoothly across stages via drag-and-drop or keyboard/quick-action controls.

**Why this priority**: The Kanban board and task lifecycle are the core daily workspace for tracking intern deliverables without touching the core recruitment/contract engine.

**Independent Test**: Can be tested by creating tasks for an assigned intern, moving a task across `BACKLOG -> TODO -> IN_PROGRESS -> IN_REVIEW -> DONE` via both drag-and-drop and quick-action/keyboard controls, toggling between Kanban and List/Timeline views, and filtering/sorting by intern, mentor, division, priority, ad-hoc flag, and due date.

**Acceptance Scenarios**:

1. **Given** an authenticated `MENTOR` or `HRD` user, **When** they create a task with title, description, intern, priority, category, due date, optional `estimated_hours`/`actual_hours`, and a valid `#RRGGBB` HEX color, **Then** the task appears in the `BACKLOG` or `TODO` column and emits a `TASK_CREATED` audit event.
2. **Given** an `INTERN` viewing their own board, **When** they move one of their validated tasks from `TODO` to `IN_PROGRESS` or `IN_REVIEW` (via drag-and-drop or quick-action menu) and add progress notes/links, **Then** the column updates immediately, persists across reloads, and records `TASK_STATUS_CHANGED` in the audit log.
3. **Given** a user on the Kanban page, **When** they search by keyword or filter by intern, mentor, division, priority, `is_ad_hoc`, or sort by due date, **Then** only matching task blocks remain visible in both Kanban and List/Timeline views.

---

### User Story 2 - HEX Color-Coding & Accessible Contrast Badges (Priority: P1)

As an `HRD` or `MENTOR` user, I want to customize task block and category colors using exact `#RRGGBB` HEX codes with automatically calculated readable text contrast in both Light Mode and Dark Mode, so that task categories are visually distinct and always legible.

**Why this priority**: Exact HEX color-coding ("Oper Balok") is a signature requirement of PRESTON's visual task management and must remain accessible across themes.

**Independent Test**: Can be tested by assigning light (e.g., `#FEF08A`) and dark (e.g., `#1E3A8A`) HEX colors to tasks, verifying invalid HEX strings are rejected, and confirming badge text automatically selects high-contrast dark or light foregrounds in both Light and Dark modes.

**Acceptance Scenarios**:

1. **Given** an `HRD` or `MENTOR` user enters a valid `#RRGGBB` HEX code on a task, **When** the task card renders in Light Mode or Dark Mode, **Then** the system computes foreground text contrast automatically to maintain legible WCAG contrast on the badge/accent.
2. **Given** a user submits a malformed color string (e.g., `#123` or `red`), **When** saving the task, **Then** the system rejects the input with a clear validation error.

---

### User Story 3 - Cross-Division Ad-Hoc Delegation & Mentor Gatekeeper (Priority: P1)

As a cross-division `EMPLOYEE`, I want to submit ad-hoc task requests (`is_ad_hoc = true`) to an intern's board, and as a `MENTOR`, I want exclusive authority to approve or reject incoming ad-hoc requests before the intern can work on them, so that interns are protected from unvetted cross-division workload overload.

**Why this priority**: Preventing unapproved cross-division task dumping is the primary governance control of the ad-hoc delegation flow.

**Independent Test**: Can be tested by having an `EMPLOYEE` submit an ad-hoc task (verifying it starts in `PENDING_VALIDATION` and emits `TASK_AD_HOC_REQUESTED`), verifying the `INTERN` cannot move it to `IN_PROGRESS` yet, and having the assigned `MENTOR` reject (requiring `rejection_notes`) or approve it (unlocking `TODO` -> `IN_PROGRESS`).

**Acceptance Scenarios**:

1. **Given** an `EMPLOYEE` submits an ad-hoc task request for an intern, **When** the request is created, **Then** `is_ad_hoc` is `true`, initial status is `PENDING_VALIDATION`, and a `TASK_AD_HOC_REQUESTED` audit event is recorded.
2. **Given** a task is in `PENDING_VALIDATION`, **When** the `INTERN` (or any non-validating user) attempts to move it to `IN_PROGRESS`, **Then** the system blocks the transition until the intern's assigned `MENTOR` approves it.
3. **Given** the assigned `MENTOR` reviews an incoming ad-hoc task, **When** they reject it without `rejection_notes`, **Then** the system requires non-empty `rejection_notes`; **When** they approve it, **Then** the task moves to `TODO` and emits `TASK_AD_HOC_VALIDATED` (or `TASK_AD_HOC_REJECTED` on rejection).

---

### User Story 4 - Role-Based Access Control (RBAC) & Workload Distribution (Priority: P2)

As a system stakeholder (`HRD`, `HR_MANAGER`, `MENTOR`, `INTERN`, `EMPLOYEE`, or `ADMIN`), I want strict role-scoped access to task boards, actions, and workload summaries, so that each user sees and modifies only what their role permits.

**Why this priority**: Enforces least-privilege boundaries across interns, mentors, cross-division employees, and HR leadership while giving HR visibility into mentor/intern load balance.

**Independent Test**: Can be tested by verifying: `INTERN` sees only their own board and cannot delete tasks or self-approve ad-hoc items; `MENTOR` manages only their assigned interns; `EMPLOYEE` sees only ad-hoc requests they submitted; `HRD`/`HR_MANAGER` view all boards and workload distribution; `ADMIN` inspects `audit_events`.

**Acceptance Scenarios**:

1. **Given** an `INTERN` requests another intern's board or attempts to delete a task, **When** the request is processed, **Then** the system denies the action with an authorization error.
2. **Given** an `HRD` or `HR_MANAGER` opens the Workload Distribution view, **When** tasks exist across mentors and interns, **Then** the system displays task counts and estimated/actual hour totals per mentor and per intern.
3. **Given** an `EMPLOYEE` views their task portal, **When** checking submitted requests, **Then** they see only `is_ad_hoc` tasks they submitted and their validation/completion status.

---

### User Story 5 - PDF Activity Report Export & Ink-Saving Print Mode ("Polosan") (Priority: P2)

As an `HRD`, `HR_MANAGER`, `MENTOR`, or `INTERN`, I want to export an intern's Kanban activity report as a PDF and print it in standard or ink-saving black-and-white ("Mode Polosan"), so that internship evaluations and documentation remain clean and economical when physical copies are needed.

**Why this priority**: Matches PRESTON's paperless-first & ink-saving print accessibility standard across all modules.

**Independent Test**: Can be tested by exporting an intern's Kanban activity report PDF and opening the print view with "Mode Polosan" toggled on—verifying heavy HEX background fills are replaced by crisp monochrome borders and typographic badges.

**Acceptance Scenarios**:

1. **Given** an authorized user selects an intern's board, **When** they trigger PDF export, **Then** the system generates a structured activity report containing task codes/titles, statuses, categories, hours, and ad-hoc flags.
2. **Given** a user opens the Kanban print view and toggles "Mode Polosan", **When** printing or previewing, **Then** heavy HEX fills are stripped into clean monochrome borders and readable black-and-white badges.

---

### Edge Cases

- **Bypassing Mentor Gatekeeper**: What happens when an `INTERN` or `EMPLOYEE` attempts to move a `PENDING_VALIDATION` ad-hoc task directly to `IN_PROGRESS` or `DONE`? The system MUST reject the transition with a validation/conflict error.
- **Cross-Mentor Validation Attempt**: What happens when a `MENTOR` attempts to validate an ad-hoc task belonging to an intern assigned to a different mentor? The system MUST reject it with an authorization error.
- **Rejection Without Reason**: What happens when a `MENTOR` rejects an ad-hoc task with empty or whitespace-only `rejection_notes`? The system MUST block the rejection and require a reason.
- **Invalid HEX Color**: What happens when a user enters a 3-digit HEX (`#FFF`), named color (`blue`), or invalid characters? The system MUST reject any value not matching `^#[0-9A-Fa-f]{6}$`.
- **Decoupled Contract Safety**: What happens to `C1`, `SO1`, and `PKWT/KONTRAK` records when tasks are created, moved, or deleted? Core recruitment and contract records (and their `LOCKED` immutability) remain completely unaffected.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST provide a decoupled Kanban Board ("Oper Balok") supporting columns `BACKLOG`, `TODO`, `IN_PROGRESS`, `IN_REVIEW`, and `DONE`, plus a `PENDING_VALIDATION` staging state and `REJECTED` outcome for ad-hoc requests.
- **FR-002**: System MUST support both drag-and-drop and accessible keyboard/quick-action status transitions, as well as an optional List/Timeline view toggle.
- **FR-003**: System MUST provide a Search, Filter, and Sort toolbar filtering by intern, mentor, division, priority, `is_ad_hoc` flag, and due date.
- **FR-004**: System MUST support full Task CRUD for `HRD`, `HR_MANAGER`, and `MENTOR` (scoped to assigned interns for `MENTOR`), including `title`, `description`, `intern_id`, `mentor_id`, `status`, `priority`, `due_date`, `category`, `color_hex`, and optional `estimated_hours` and `actual_hours`.
- **FR-005**: System MUST validate `color_hex` against `^#[0-9A-Fa-f]{6}$` and automatically compute accessible foreground contrast for badge text in both Light Mode and Dark Mode.
- **FR-006**: System MUST allow `EMPLOYEE` users to submit cross-division ad-hoc task requests (`is_ad_hoc = true`) which MUST start in `PENDING_VALIDATION` and CANNOT enter `IN_PROGRESS` until approved by the intern's assigned `MENTOR`.
- **FR-007**: System MUST require non-empty `rejection_notes` when a `MENTOR` rejects an incoming ad-hoc task.
- **FR-008**: System MUST enforce 6-role RBAC (`HRD`, `HR_MANAGER`, `MENTOR`, `INTERN`, `EMPLOYEE`, `ADMIN`) across all task endpoints and views, blocking `INTERN` from viewing other boards, deleting tasks, or self-approving ad-hoc tasks.
- **FR-009**: System MUST provide a Workload Distribution summary for `HRD` and `HR_MANAGER` showing task counts and hours across mentors and interns.
- **FR-010**: System MUST record `TASK_CREATED`, `TASK_AD_HOC_REQUESTED`, `TASK_AD_HOC_VALIDATED`, `TASK_AD_HOC_REJECTED`, and `TASK_STATUS_CHANGED` atomically in the `audit_events` outbox table with `actor_id` and structured payload.
- **FR-011**: System MUST support exporting an intern's Kanban activity report to PDF and provide `@media print` views with a toggleable monochrome ink-saving "Mode Polosan".
- **FR-012**: System MUST remain strictly decoupled from the core Contract Engine (`C1` -> `SO1` -> `PKWT/KONTRAK`) without altering contract immutability rules.

### Key Entities *(include if feature involves data)*

- **Task**: Decoupled work item linked to `Intern` (`intern_id`), `Mentor` (`mentor_id`), and creator/requester (`created_by`), with `title`, `description`, `status`, `priority`, `category`, `color_hex`, `is_ad_hoc`, `rejection_notes`, `progress_notes`, `due_date`, `estimated_hours`, `actual_hours`, `validated_by`, and `validated_at`.
- **Audit Event**: Existing outbox table extended with task lifecycle event types (`TASK_CREATED`, `TASK_AD_HOC_REQUESTED`, `TASK_AD_HOC_VALIDATED`, `TASK_AD_HOC_REJECTED`, `TASK_STATUS_CHANGED`).
- **User Role (`EMPLOYEE`)**: Extended role allowing cross-division staff to submit `is_ad_hoc` task requests and track their status.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of ad-hoc tasks submitted by `EMPLOYEE` start in `PENDING_VALIDATION` and 100% of unauthorized attempts to move them to `IN_PROGRESS` before `MENTOR` approval are blocked.
- **SC-002**: 100% of task lifecycle transitions (`TASK_CREATED`, `TASK_AD_HOC_REQUESTED`, `TASK_AD_HOC_VALIDATED`, `TASK_AD_HOC_REJECTED`, `TASK_STATUS_CHANGED`) produce an atomic `audit_events` record.
- **SC-003**: 100% of `#RRGGBB` HEX color badges maintain readable foreground contrast in both Light and Dark modes.
- **SC-004**: `HRD` and `MENTOR` users can create, color-code, or transition a task block in under 15 seconds using either drag-and-drop or keyboard quick-actions.
- **SC-005**: Automated test suite verifies ad-hoc gatekeeper enforcement, cross-role RBAC boundaries (`EMPLOYEE`/`INTERN`/`MENTOR`/`HRD`), HEX validation, and audit outbox emission with 100% pass rate, with zero regressions in core v1 contract tests.

## Assumptions

- **A-001**: Only interns with an existing `Intern` profile (typically `ONBOARDING` or `ACTIVE`) can have tasks assigned to their board.
- **A-002**: `estimated_hours` and `actual_hours` are captured manually in v1/002 as schema hooks for Phase 2 Odoo attendance correlation; no live Odoo sync is included in this module.
- **A-003**: `EMPLOYEE` accounts can be provisioned by `ADMIN` (or seeded for testing) and are scoped exclusively to submitting and tracking their own ad-hoc task requests.

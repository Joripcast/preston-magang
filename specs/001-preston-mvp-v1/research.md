# Technical Research & Decisions: PRESTON MVP v1

**Feature**: `001-preston-mvp-v1`  
**Date**: 2026-11-29  
**Stack**: Next.js (App Router), TypeScript, Tailwind CSS, PostgreSQL

## Summary of Technical Decisions

### 1. Full-Stack Architecture: Next.js App Router + Decoupled Service Layer
- **Decision**: Use Next.js App Router (`src/app/`) with Route Handlers (`src/app/api/v1/...`) for the REST API-First backend and React Server/Client Components with Tailwind CSS for the corporate UI. Keep all business logic, state machines, RBAC guards, and adapters under `src/server/` (`services/`, `adapters/`, `repositories/`, `domain/`), completely decoupled from Next.js Route Handlers.
- **Rationale**: Satisfies both the user's Next.js App Router + TypeScript + Tailwind CSS stack and Constitution Principle II (thin controllers/route handlers, separation of core & integration layers). Route Handlers act purely as HTTP transport (parse request, verify JWT, call service, return standardized JSON envelope).
- **Alternatives Considered**: Separate Express/Fastify backend + Next.js frontend. Rejected because Next.js App Router Route Handlers run on Node.js natively, eliminate dual-repo/CORS overhead for standalone v1 go-live, and still allow extracting `src/server/` into a standalone Node.js service in the future if needed.

### 2. Database Access & Migrations: PostgreSQL + Prisma ORM (or Drizzle)
- **Decision**: Use **PostgreSQL 16** with **Prisma ORM** (strict TypeScript types, declarative schema, `prisma migrate` for versioned SQL migrations, native `Json` type for PostgreSQL `JSONB`, and interactive transactions `prisma.$transaction`).
- **Rationale**: Ensures strong relational integrity across `C1` -> `SO1` -> `PKWT/KONTRAK`, atomic writes to `audit_events` in the same DB transaction as state changes (Outbox Pattern), and clean TypeScript ergonomics.
- **Alternatives Considered**: Raw `pg` pool or Knex.js. Rejected because manual SQL mapping increases boilerplate and drift risk; Prisma's `$transaction` + typed `JSONB` payloads accelerate safe delivery while keeping SQL migrations inspectable.

### 3. Authentication & RBAC: Stateless JWT + HTTP-Only Cookie / Bearer Header
- **Decision**: Implement JWT authentication (`jose` library, Edge- & Node-compatible) issuing signed access tokens containing `sub` (`userId`), `role` (`HRD` | `HR_MANAGER` | `MENTOR` | `INTERN` | `ADMIN`), and `email`. Support both `Authorization: Bearer <token>` (for future internal GSI API consumers per Constitution) and `HttpOnly; SameSite=Lax` cookies (for the Next.js web UI). Passwords hashed with `bcryptjs` / `argon2`.
- **Rationale**: Meets the REST API-First JWT requirement as GSI's Single Source of Truth while protecting browser sessions against XSS. Every API Route Handler enforces server-side RBAC via a centralized `withAuth(roles)` guard.
- **Alternatives Considered**: NextAuth/Auth.js with OAuth. Rejected for v1 because v1 must be 100% standalone without external IdP dependencies; `jose` JWTs are lightweight and easy to bridge to Azure AD / SSO in Phase 2.

### 4. PDF Generation & Print Accessibility
- **Decision**: Use **`@react-pdf/renderer`** (or server-side HTML-to-PDF via `pdfkit` / `@react-pdf/renderer`) in a dedicated `PdfGeneratorService` to produce deterministic, versioned PDFs for Offering Letters (`SO1`), Final Contracts (`PKWT/KONTRAK`), and Summary Reports. For browser printing, provide dedicated print views styled with Tailwind `print:` utilities and `@media print` CSS, including a toggleable **Ink-Saving Black & White ("Polosan")** mode (`data-print-mode="bw-eco"` stripping background fills, shadows, and colored borders).
- **Rationale**: `@react-pdf/renderer` runs purely in Node.js without needing a headless Chromium binary (avoiding heavy Docker images and Windows/Linux binary issues), producing crisp, reproducible PDFs saved directly through `StorageAdapter`.
- **Alternatives Considered**: Puppeteer / Playwright PDF rendering. Rejected for v1 due to ~300MB Chromium runtime overhead and sandbox complexity in standalone deployments.

### 5. Storage Abstraction (`StorageAdapter`)
- **Decision**: Define a TypeScript `StorageAdapter` interface (`savePdf`, `getPdfStream`, `deletePdf`, `healthCheck`) in `src/server/adapters/storage/storage.adapter.ts`. Implement `LocalStorageAdapter` in v1 writing to `<STORAGE_ROOT>/{tahun}/{bulan}/{kode_kontrak}.pdf` (e.g., `/storage/2026/11/PKWT-2026-0001.pdf`) while persisting `file_url` and `storage_provider = 'LOCAL'` in PostgreSQL.
- **Rationale**: Satisfies Constitution Principle II and allows unit/integration tests to inject an `InMemoryStorageAdapter` or mock, and Phase 2 to plug in `SharePointStorageAdapter` via environment/DI configuration without touching controllers or domain services.
- **Alternatives Considered**: Direct `fs.writeFile` in route handlers. Rejected as a direct Constitution violation.

### 6. Signed PDF Upload Validation
- **Decision**: Validate uploaded signed files in `SignatureService` on three checks before persisting: (1) file size `<= 10 MB`, (2) `Content-Type` / MIME `application/pdf`, and (3) magic bytes check (`%PDF-` at byte offset 0).
- **Rationale**: Prevents disguised non-PDF uploads (e.g., renamed `.docx` or `.png`) and storage bloat per Clarifications Q5.

### 7. Testing Strategy
- **Decision**: Use **Vitest** for fast unit & service-layer integration tests (covering `C1` -> `SO1` -> `PKWT/KONTRAK` relational flow, `LOCKED` `403`/`409` enforcement, RBAC matrix, and `StorageAdapter` swapping) + **Playwright** (optional E2E smoke) against a test PostgreSQL database.
- **Rationale**: Vitest has native TypeScript/ESM support and fast execution in CI and local Windows/Linux environments.

---

description: "Ordered implementation tasks for GSI Unified SSO, Cross-App RBAC Sync & Fleet App Switcher (Phase 4)"
---

# Tasks: GSI Unified SSO, Cross-App RBAC Sync & Fleet App Switcher (Phase 4)

**Input**: Design documents from `/specs/004-gsi-unified-sso-switcher/`  
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/bridge-and-sso.md`, `quickstart.md`

**Organization**: Dikelompokkan per repositori sesuai permintaan:
1. Shared Bridge & Dual-Hash Auth
2. RAHMA (`E:\Kodingan\rahma-kpi`)
3. PRESTON (`E:\Kodingan\preston-magang`)
4. DERBY (`E:\Kodingan\derby-repo`)
5. Cross-App Verification & Tests

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Dapat dijalankan paralel (file berbeda, tanpa dependensi tugas yang belum selesai)
- **[Story]**: Pemetaan ke User Story di `spec.md` (`[US1]` Dual-Hash Identity Sync, `[US2]` Canonical RBAC, `[US3]` Seamless SSO & Global Logout, `[US4]` Fleet App Switcher UI/UX)

---

## 1. Shared Bridge & Dual-Hash Auth (Fondasi Lintas Repo)

**Purpose**: Menyiapkan konfigurasi lingkungan bersama, kontrak tanda tangan `HMAC-SHA256`, helper Phase 4 gate (`ROLLOUT_PHASE >= 4`), matriks RBAC kanonik, dan verifikasi dual-hash (`scrypt` + `bcrypt`).

- [x] T001 [P] Configure shared `GSI_BRIDGE_SECRET`, `RAHMA_BASE_URL`, `PRESTON_BASE_URL`, `DERBY_BASE_URL`, and `*_ROLLOUT_PHASE=4` in `E:\Kodingan\rahma-kpi\.env.example`, `E:\Kodingan\preston-magang\.env.example`, and `E:\Kodingan\derby-repo\.env.example`
- [x] T002 [P] [US2] Create `isPhase4Enabled()` and deterministic `CanonicalRole` + `DivisionCode` mapping helpers (per `data-model.md` `CanonicalRole` / `DivisionCode`) in `E:\Kodingan\rahma-kpi\src\lib\canonical-rbac.js`
- [x] T003 [P] [US2] Create `isPhase4Enabled()` and deterministic `CanonicalRole` + `DivisionCode` mapping helpers in `E:\Kodingan\preston-magang\src\lib\canonical-rbac.ts`
- [x] T004 [P] [US2] Create `isPhase4Enabled()` and deterministic `CanonicalRole` + `DivisionCode` mapping helpers in `E:\Kodingan\derby-repo\src\lib\canonical-rbac.ts`
- [x] T005 [P] [US1] Install `bcryptjs` in `E:\Kodingan\rahma-kpi\package.json` and `E:\Kodingan\derby-repo\package.json` (plus `@types/bcryptjs` in DERBY)
- [x] T006 [P] [US1] Implement dual-hash `verifyPassword` (`scrypt:` / `salt:hex` via `node:crypto` + `$2a$/$2b$/$2y$` via `bcryptjs`) and `computePwdSig` in `E:\Kodingan\rahma-kpi\src\lib\auth.js`
- [x] T007 [P] [US1] Implement dual-hash `verifyPassword` (`bcryptjs` + `scrypt:` / `salt:hex` via `node:crypto`) and `computePwdSig` in `E:\Kodingan\preston-magang\src\server\auth\jwt.ts`
- [x] T008 [P] [US1] Implement dual-hash `verifyPassword` (`scrypt` + `bcryptjs`) in `E:\Kodingan\derby-repo\src\lib\security.ts`

**Checkpoint**: Fondasi dual-hash, feature flag Phase 4, dan pemetaan peran kanonik tersedia di ketiga repositori.

---

## 2. RAHMA (`E:\Kodingan\rahma-kpi` — `pg.Pool` tanpa Prisma, Vanilla HTML/CSS/JS)

**Purpose**: Implementasi skema `pg.Pool`, sinkronisasi identitas, pembatasan `INTERN_READONLY`, SSO anti-replay, Global Logout, `/api/health`, dan Vanilla UI **GSI Fleet App Switcher**.

- [x] T009 [US1] Add idempotent SQL migrations in `initDatabase()` (`users.canonical_role`, `users.division_code`, `users.avatar_url`, `users.is_active`, `users.pwd_sig`, plus `processed_bridge_events` and `sso_consumed_nonces` per `data-model.md`) in `E:\Kodingan\rahma-kpi\src\db.js` (NO Prisma)
- [x] T010 [US2] Enforce runtime `canonical_role`, `division_code`, `is_active`, `pwd_sig` validation and `INTERN_READONLY` read-only restriction in session middleware `E:\Kodingan\rahma-kpi\src\lib\auth.js` (depends on T002, T006, T009)
- [x] T011 [P] [US1] Add `dispatchIdentitySync` (`user.identity.synced`) and `dispatchGlobalLogout` (`user.session.revoked`) with `HMAC-SHA256` `X-GSI-*` headers to `E:\Kodingan\rahma-kpi\src\lib\bridge.js`
- [x] T012 [P] [US4] Create uniform health probe endpoint `GET /api/health` returning `{ ok, app: "RAHMA", phase }` in `E:\Kodingan\rahma-kpi\app\api\health\route.js`
- [x] T013 [US1] Create `POST /api/v1/bridge/identity-sync` (Phase 4 gate `403`, HMAC + `<=300s` timestamp, `processed_bridge_events.event_id` idempotency, lowercase `email` `UPSERT`, session revocation) in `E:\Kodingan\rahma-kpi\app\api\v1\bridge\identity-sync\route.js` (depends on T009, T010, T011)
- [x] T014 [US1] Trigger `dispatchIdentitySync` on user creation, profile update, and password change in `E:\Kodingan\rahma-kpi\app\api\auth\signup\route.js`, `E:\Kodingan\rahma-kpi\app\api\auth\profile\route.js`, `E:\Kodingan\rahma-kpi\app\api\auth\password\change\route.js`, and `E:\Kodingan\rahma-kpi\app\api\admin\users\route.js` (depends on T011)
- [x] T015 [US3] Upgrade `POST /api/auth/sso-handoff` and `GET /api/auth/sso-consume` with Phase 4 gate, `sso_consumed_nonces.jti` anti-replay (60s TTL), `canonical_role`/`division_code` sync, and `HttpOnly` + `Secure` cookie in `E:\Kodingan\rahma-kpi\app\api\auth\sso-handoff\route.js` and `E:\Kodingan\rahma-kpi\app\api\auth\sso-consume\route.js` (depends on T009, T010)
- [x] T016 [US3] Support `?global=1` in `POST /api/auth/logout` to revoke local `jti` and dispatch `user.session.revoked` to PRESTON and DERBY in `E:\Kodingan\rahma-kpi\app\api\auth\logout\route.js` (depends on T011)
- [x] T017 [US4] Expose `rolloutPhase` and safe Fleet URLs in `E:\Kodingan\rahma-kpi\app\api\auth\config\route.js` and build Vanilla **GSI Fleet App Switcher** (9-dot bento, `Alt+G`, 3 cards `#0084D1`/`#0A7B83`/`#D97706`, role badges, `/api/health` dots, Global Logout, Light/Dark, `@media print` hidden) in `E:\Kodingan\rahma-kpi\public\index.html`, `E:\Kodingan\rahma-kpi\public\styles.css`, and `E:\Kodingan\rahma-kpi\public\app.js` (depends on T012, T015, T016)

**Checkpoint**: RAHMA siap menjalankan Phase 4 secara mandiri maupun terhubung dengan PRESTON & DERBY tanpa Prisma.

---

## 3. PRESTON (`E:\Kodingan\preston-magang` — Prisma ORM + React 19 + Tailwind v4)

**Purpose**: Implementasi skema Prisma, `guard.ts` session/RBAC sync, bridge `identity-sync`, SSO anti-replay, Global Logout, serta upgrade `GsiFleetAppSwitcher` + `QuickCommandModal`.

- [x] T018 [US1] Add `CanonicalRole`, `DivisionCode`, `User.canonicalRole`, `User.divisionCode`, `User.pwdSig`, `User.minTokenIat`, and `SsoConsumedNonce` (per `data-model.md`) in `E:\Kodingan\preston-magang\prisma\schema.prisma` and run `npx prisma generate` / `npx prisma db push`
- [x] T019 [US2] Update `signAuthToken` (include `iat`, `pwdSig`) and `guard.ts` (`requireAuth` validating `User.isActive`, `User.role`, `User.pwdSig`, `User.minTokenIat`, and `CanonicalRole` sync) in `E:\Kodingan\preston-magang\src\server\auth\jwt.ts` and `E:\Kodingan\preston-magang\src\server\auth\guard.ts` (depends on T003, T007, T018)
- [x] T020 [P] [US1] Add `dispatchIdentitySync`, `dispatchGlobalLogout`, and Phase 4 SSO token helpers (`jti`, `canonical_role`, `division_code`, `target_app`, 60s TTL) in `E:\Kodingan\preston-magang\src\lib\bridge.ts`
- [x] T021 [P] [US4] Update `GET /api/health` to include `{ ok, app: "PRESTON", phase }` in `E:\Kodingan\preston-magang\src\app\api\health\route.ts`
- [x] T022 [US1] Create `POST /api/v1/bridge/identity-sync` (Phase 4 gate `403`, HMAC + `ProcessedBridgeEvent.eventId` idempotency, lowercase `User.email` `UPSERT`, `User.minTokenIat` / `User.pwdSig` revocation) in `E:\Kodingan\preston-magang\src\app\api\v1\bridge\identity-sync\route.ts` (depends on T018, T019, T020)
- [x] T023 [US1] Trigger `dispatchIdentitySync` on user registration, profile/password update, and admin user creation in `E:\Kodingan\preston-magang\src\app\api\v1\auth\register\route.ts`, `E:\Kodingan\preston-magang\src\app\api\v1\auth\profile\route.ts`, and `E:\Kodingan\preston-magang\src\app\api\v1\admin\users\route.ts` (depends on T020)
- [x] T024 [US3] Upgrade `POST /api/auth/sso-handoff` and `GET /api/auth/sso-consume` with Phase 4 gate, `SsoConsumedNonce.jti` anti-replay, and `CanonicalRole` sync in `E:\Kodingan\preston-magang\src\app\api\auth\sso-handoff\route.ts` and `E:\Kodingan\preston-magang\src\app\api\auth\sso-consume\route.ts` (depends on T018, T019, T020)
- [x] T025 [US3] Support `?global=1` on logout in `E:\Kodingan\preston-magang\src\app\api\v1\auth\logout\route.ts` (and expose `E:\Kodingan\preston-magang\src\app\api\auth\logout\route.ts` alias) to dispatch `user.session.revoked` to RAHMA and DERBY (depends on T020)
- [x] T026 [US4] Upgrade `GsiFleetAppSwitcher` to topbar 9-dot bento popover (`Alt+G`, 3 cards `#0084D1`/`#0A7B83`/`#D97706`, role badges, `/api/health` dots, Global Logout, Light/Dark, `no-print`) and integrate Fleet SSO actions into `QuickCommandModal` (`Ctrl+K` / `⌘K`) gated by `PRESTON_ROLLOUT_PHASE >= 4` in `E:\Kodingan\preston-magang\src\components\GsiFleetAppSwitcher.tsx`, `E:\Kodingan\preston-magang\src\components\AppShell.tsx`, and `E:\Kodingan\preston-magang\src\components\QuickCommandModal.tsx` (depends on T021, T024, T025)

**Checkpoint**: PRESTON siap menjalankan Phase 4 dengan sinkronisasi identitas, RBAC kanonik, dan UI Switcher + `Ctrl+K`.

---

## 4. DERBY (`E:\Kodingan\derby-repo` — Prisma ORM + React 19 + Tailwind v4)

**Purpose**: Implementasi skema Prisma, `guard.ts` session/RBAC sync, bridge `identity-sync`, SSO anti-replay, Global Logout, `/api/health`, dan React **GSI Fleet App Switcher** + `Ctrl+K`.

- [x] T027 [US1] Add `CanonicalRole`, `User.canonicalRole`, `User.divisionCode`, `User.minTokenIat`, and `SsoConsumedNonce` (per `data-model.md`) in `E:\Kodingan\derby-repo\prisma\schema.prisma` and run `npx prisma generate` / `npx prisma db push`
- [x] T028 [US2] Update `guard.ts` to validate `User.isActive`, `User.role`, `User.pwdSig`, `User.minTokenIat`, and `CanonicalRole` sync in `E:\Kodingan\derby-repo\src\lib\guard.ts` (depends on T004, T008, T027)
- [x] T029 [P] [US1] Add `dispatchIdentitySync`, `dispatchGlobalLogout`, and Phase 4 SSO token helpers (`jti`, `canonical_role`, `division_code`, `target_app`, 60s TTL) in `E:\Kodingan\derby-repo\src\lib\bridge.ts`
- [x] T030 [P] [US4] Create uniform health probe endpoint `GET /api/health` returning `{ ok, app: "DERBY", phase }` in `E:\Kodingan\derby-repo\src\app\api\health\route.ts`
- [x] T031 [US1] Create `POST /api/v1/bridge/identity-sync` (Phase 4 gate `403`, HMAC + `ProcessedBridgeEvent.eventId` idempotency, lowercase `User.email` `UPSERT`, `User.minTokenIat` / `User.pwdSig` revocation) in `E:\Kodingan\derby-repo\src\app\api\v1\bridge\identity-sync\route.ts` (depends on T027, T028, T029)
- [x] T032 [US1] Trigger `dispatchIdentitySync` on user signup and workspace profile/avatar updates in `E:\Kodingan\derby-repo\src\app\api\auth\signup\route.ts` and `E:\Kodingan\derby-repo\src\app\api\v1\workspace\avatar\route.ts` (depends on T029)
- [x] T033 [US3] Upgrade `POST /api/auth/sso-handoff` and `GET /api/auth/sso-consume` with Phase 4 gate, `SsoConsumedNonce.jti` anti-replay, and `CanonicalRole` sync in `E:\Kodingan\derby-repo\src\app\api\auth\sso-handoff\route.ts` and `E:\Kodingan\derby-repo\src\app\api\auth\sso-consume\route.ts` (depends on T027, T028, T029)
- [x] T034 [US3] Support `?global=1` in `POST /api/auth/logout` to revoke local session and dispatch `user.session.revoked` to RAHMA and PRESTON in `E:\Kodingan\derby-repo\src\app\api\auth\logout\route.ts` (depends on T029)
- [x] T035 [US4] Implement topbar 9-dot bento **GSI Fleet App Switcher** (`Alt+G`, 3 cards `#0084D1`/`#0A7B83`/`#D97706`, role badges, `/api/health` dots, Global Logout, Light/Dark, `@media print` hidden) and integrate Fleet SSO actions into Command Palette (`Ctrl+K` / `⌘K`) gated by `DERBY_ROLLOUT_PHASE >= 4` in `E:\Kodingan\derby-repo\src\components\` (depends on T030, T033, T034)

**Checkpoint**: DERBY siap menjalankan Phase 4 secara penuh dengan tetap mempertahankan perilaku Phase 1–3 saat `DERBY_ROLLOUT_PHASE < 4`.

---

## 5. Cross-App Verification & Tests

**Purpose**: Pengujian otomatis di ketiga repositori untuk dual-hash, canonical RBAC, Phase 4 gate (`403`), SSO 60s + anti-replay `jti`, idempotensi `identity-sync`, Global Logout, dan non-regresi.

- [x] T036 [P] [US1][US2][US3] Add unit & integration tests for dual-hash (`scrypt` + `bcrypt`), canonical RBAC mapping (`INTERN_READONLY`), `RAHMA_ROLLOUT_PHASE < 4` (`403`), SSO 60s anti-replay `jti`, and `identity-sync` idempotency in `E:\Kodingan\rahma-kpi\tests\engine.test.js`
- [x] T037 [P] [US1][US2][US3] Add Vitest unit & integration tests for dual-hash, canonical RBAC mapping, `PRESTON_ROLLOUT_PHASE < 4` (`403`), SSO 60s + expired/replay rejection, Global Logout, and `identity-sync` idempotency in `E:\Kodingan\preston-magang\tests\unit\phase4-sso-rbac.test.ts` and `E:\Kodingan\preston-magang\tests\integration\phase4-identity-sync.test.ts`
- [x] T038 [P] [US1][US2][US3] Add Vitest unit & integration tests for dual-hash, canonical RBAC mapping, `DERBY_ROLLOUT_PHASE < 4` (`403`), SSO 60s + expired/replay rejection, Global Logout, and `identity-sync` idempotency in `E:\Kodingan\derby-repo\tests\unit\phase4-sso-rbac.test.ts` and `E:\Kodingan\derby-repo\tests\integration\phase4-identity-sync.test.ts`
- [x] T039 Run full verification suite across all 3 repositories (`npm test` in RAHMA; `npm run typecheck && npm test` in PRESTON; `npm run typecheck && npm test` in DERBY) and validate E2E flows in `specs/004-gsi-unified-sso-switcher/quickstart.md` (depends on T036, T037, T038)

---

## Dependencies & Execution Order

1. **Shared Foundation (T001–T008)** wajib selesai terlebih dahulu; seluruh tugas T001–T008 dapat berjalan paralel (`[P]`).
2. **RAHMA (T009–T017)**, **PRESTON (T018–T026)**, dan **DERBY (T027–T035)** dapat dikerjakan paralel antar-tim/repositori setelah T001–T008 selesai.
3. **Cross-App Verification (T036–T039)**: T036–T038 paralel per repo, diakhiri oleh T039 (validasi menyeluruh + E2E `quickstart.md`).

### Suggested MVP Scope

Mulai dengan **T001–T008** (Shared Dual-Hash & Canonical RBAC) + **T009–T015** (RAHMA) + **T018–T024** (PRESTON) + **T027–T033** (DERBY) untuk mengaktifkan **Dual-Hash Identity Sync + Canonical RBAC + Seamless SSO**, lalu lanjutkan ke **Global Logout** dan **GSI Fleet App Switcher UI/UX**.

# Implementation Plan: GSI Unified SSO, Cross-App RBAC Sync & Fleet App Switcher (Phase 4)

**Branch**: `004-gsi-unified-sso-switcher` | **Date**: 2026-12-10 | **Spec**: [spec.md](spec.md)  
**Input**: Feature specification from `/specs/004-gsi-unified-sso-switcher/spec.md`

---

## Summary

Mengimplementasikan **Phase 4** dari ekosistem **GSI Fleet Triad** di tiga repositori terpisah (**RAHMA** `:3456`, **PRESTON** `:3000`, **DERBY** `:3001`) sesuai stack masing-masing:
1. **Dual-Hash Password Verification**: Dukungan verifikasi `scrypt` (`node:crypto`) dan `bcrypt` (`bcryptjs`) di ketiga aplikasi tanpa migrasi paksa kata sandi lama.
2. **Cross-App Identity Sync (`POST /api/v1/bridge/identity-sync`)**: Sinkronisasi otomatis `user.identity.synced` dan `user.session.revoked` bertanda tangan `HMAC-SHA256` (`GSI_BRIDGE_SECRET`) dengan idempotensi `processed_bridge_events` dan pencabutan sesi seketika (`pwdSig` / `min_token_iat` / `jti`).
3. **Canonical RBAC Mapping**: Penambahan `canonical_role` & `division_code` serta pemetaan deterministik ke peran lokal yang ditegakkan oleh `guard.ts` (PRESTON & DERBY) dan `auth.js` (RAHMA).
4. **Seamless SSO Handoff & Global Logout**: Upgrade `/api/auth/sso-handoff`, `/api/auth/sso-consume` (anti-replay `jti` nonce, TTL 60s), dan `/api/auth/logout?global=1`.
5. **GSI Fleet App Switcher UI/UX**: Komponen seragam (bento 9-titik, `Alt+G`, integrasi `Ctrl+K` di PRESTON/DERBY, Light & Night-Comfort Dark Mode, health probe `/api/health`, tersembunyi pada `@media print`), seluruhnya diisolasi di bawah **`ROLLOUT_PHASE >= 4`**.

---

## Technical Context

**Languages / Runtimes**:
- **RAHMA** (`E:\Kodingan\rahma-kpi`): Node.js `>=22.5`, Next.js 16 App Router (JavaScript ESM), Vanilla HTML/CSS/JS (`public/`), **tanpa Prisma** (`pg.Pool` langsung ke PostgreSQL 18 `rahma_kpi`).
- **PRESTON** (`E:\Kodingan\preston-magang`): Node.js `>=20`, Next.js 15 App Router, React 19, Strict TypeScript, Prisma ORM + PostgreSQL, Tailwind CSS v4.
- **DERBY** (`E:\Kodingan\derby-repo`): Node.js `>=22.0`, Next.js 16 App Router, React 19, Strict TypeScript, Prisma ORM + `pg.Pool`, Tailwind CSS v4.

**Primary Dependencies**:
- `node:crypto` (HMAC-SHA256, `scryptSync`, `timingSafeEqual`, `randomUUID`) di ketiga repo.
- `bcryptjs` (sudah ada di PRESTON; ditambahkan ke RAHMA & DERBY sebagai dependency pure-JS untuk verifikasi `$2a$`/`$2b$`/`$2y$`).
- `jose` (JWT di PRESTON & DERBY), `pg` (di ketiga repo), `lucide-react` (PRESTON & DERBY).

**Testing**:
- **RAHMA**: `npm test` (`node tests/engine.test.js`)
- **PRESTON**: `npm run typecheck && npm test` (`vitest run`)
- **DERBY**: `npm run typecheck && npm test` (`vitest run`)

**Constraints**:
- Tidak menambahkan Prisma ke RAHMA (`pg.Pool` only).
- Seluruh fitur Phase 4 terisolasi di bawah `RAHMA_ROLLOUT_PHASE=4`, `PRESTON_ROLLOUT_PHASE=4`, `DERBY_ROLLOUT_PHASE=4` (jika `< 4`, endpoint mengembalikan `HTTP 403` dan tombol switcher tidak dirender).
- Non-regresi penuh terhadap fitur Phase 1–3 di seluruh repo.

---

## Constitution Check

*GATE: Must pass before Phase 0 research and re-checked after Phase 1 design.*

1. **Standalone-First, Future-Proof Architecture**: PASS — Setiap aplikasi tetap berjalan mandiri; bila satu aplikasi offline saat sinkronisasi, transaksi lokal tidak gagal dan event tersimpan di outbox untuk retry.
2. **Separation of Core & Integration Layer**: PASS — Logika bridge HMAC, canonical RBAC, dan dual-hash terisolasi di `src/lib/*` dan `src/server/*`, bukan di controller/UI.
3. **Event-Driven Auditability (Outbox Pattern)**: PASS — `processed_bridge_events` dan `audit_events`/`outbox_events` mencatat seluruh sinkronisasi identitas dan pencabutan sesi.
4. **Strict Immutability & RBAC Enforcement**: PASS — Perubahan peran/status aktif langsung ditegakkan oleh `guard.ts` / `auth.js` di sisi server; `INTERN` di RAHMA dibatasi read-only.
5. **Automated Verification & Test Discipline**: PASS — Rencana mencakup unit & integration test di ketiga repo (`vitest` dan `tests/engine.test.js`).

---

## Project Structure

### Documentation (this feature)

```text
specs/004-gsi-unified-sso-switcher/
├── plan.md                        # Dokumen ini
├── research.md                    # Keputusan teknis dual-hash, Phase 4 gate, canonical RBAC, health probe
├── data-model.md                  # Perubahan skema DB per repo & matriks peran kanonik
├── quickstart.md                  # Panduan konfigurasi .env & verifikasi E2E
├── contracts/
│   └── bridge-and-sso.md          # Kontrak API identity-sync, sso-handoff, sso-consume, logout, health
└── checklists/
    └── requirements.md            # Checklist kualitas spesifikasi
```

### Target Files per Repository

#### 1. RAHMA (`E:\Kodingan\rahma-kpi` — `pg.Pool`, NO Prisma, Vanilla UI)
- `package.json`: Tambah dependency `bcryptjs`.
- `src/db.js`:
  - Migrasi idempoten di `initDatabase()`: tambah `canonical_role`, `division_code`, `avatar_url`, `is_active`, `pwd_sig` pada `users`; buat tabel `processed_bridge_events` dan `sso_consumed_nonces`.
- `src/lib/canonical-rbac.js` *(baru)*:
  - Helper `isPhase4Enabled()` (`Number(process.env.RAHMA_ROLLOUT_PHASE || 1) >= 4`), pemetaan `canonical_role` + `division_code` $\leftrightarrow$ `role` RAHMA (`CPMD_ADMIN`, `EXECUTIVE`, `DIV_LEADER`, `INTERN_READONLY`).
- `src/lib/auth.js`:
  - Upgrade `verifyPassword` untuk dual-hash (`scrypt:` / `salt:hex` dan `$2a$`/`$2b$`/`$2y$` via `bcryptjs`).
  - Sinkronisasi `canonical_role`, `division_code`, `is_active`, dan `pwd_sig` pada validasi sesi; batasi `INTERN_READONLY` hanya untuk read-only.
  - Tambah helper pencabutan sesi lintas-app (`revokeUserSessionsByEmail`).
- `src/lib/bridge.js`:
  - Tambah helper pengiriman `user.identity.synced` dan `user.session.revoked` ke `PRESTON_BASE_URL` dan `DERBY_BASE_URL` dengan header `X-GSI-*` (`HMAC-SHA256`).
- `app/api/health/route.js` *(baru)*: Endpoint `GET /api/health` untuk Fleet health probe.
- `app/api/v1/bridge/identity-sync/route.js` *(baru)*: Handler `POST /api/v1/bridge/identity-sync` (gate Phase 4, verifikasi HMAC + timestamp $\le 300$s + idempotensi `processed_bridge_events`, `UPSERT` user, invalidasi sesi).
- `app/api/auth/sso-handoff/route.js` & `app/api/auth/sso-consume/route.js`: Upgrade Phase 4 (nonce `jti` anti-replay di `sso_consumed_nonces`, `canonical_role`, `division_code`, sync profil/RBAC).
- `app/api/auth/logout/route.js`: Dukung `?global=1` saat Phase 4 untuk mengirim `user.session.revoked` ke PRESTON & DERBY.
- `app/api/auth/signup/route.js`, `app/api/auth/password/change/route.js`, `app/api/auth/profile/route.js`, `app/api/admin/users/route.js`: Picu sinkronisasi `user.identity.synced` saat akun dibuat/diubah bila Phase 4 aktif.
- `app/api/auth/config/route.js`: Ekspos `rolloutPhase` dan `fleetUrls` (aman, tanpa secret).
- `public/index.html`, `public/styles.css`, `public/app.js`:
  - Render tombol bento 9-titik **GSI Fleet App Switcher** di topbar (hanya saat `rolloutPhase >= 4`), popover 3 aplikasi (`#0084D1`, `#0A7B83`, `#D97706`), lencana peran lintas aplikasi, indikator `/api/health`, tombol **Global Logout**, pintasan `Alt+G`, dukungan Light/Night-Comfort Dark Mode, dan `display: none !important` di `@media print`.
- `tests/engine.test.js`: Tambah test dual-hash, canonical RBAC mapping, Phase 4 gate (`403`), SSO anti-replay `jti`, dan idempotensi `identity-sync`.

#### 2. PRESTON (`E:\Kodingan\preston-magang` — Prisma + React 19 + Tailwind v4)
- `prisma/schema.prisma`:
  - Tambah enum `CanonicalRole`, `DivisionCode`; tambah `canonicalRole`, `divisionCode`, `pwdSig`, `minTokenIat` pada `User`; tambah model `SsoConsumedNonce`.
- `src/lib/canonical-rbac.ts` *(baru)*:
  - Helper `isPhase4Enabled()` (`Number(process.env.PRESTON_ROLLOUT_PHASE ?? 1) >= 4`) dan pemetaan `CanonicalRole` $\leftrightarrow$ `Role` PRESTON (`ADMIN`, `HR_MANAGER`, `HRD`, `MENTOR`, `EMPLOYEE`, `INTERN`).
- `src/server/auth/jwt.ts` & `src/server/auth/guard.ts`:
  - Upgrade `verifyPassword` untuk dual-hash (`bcryptjs` + `scrypt:` / `salt:hex` via `node:crypto`).
  - Sertakan `iat` & `pwdSig` di JWT; `guard.ts` memvalidasi `isActive`, `role`, `pwdSig`, dan `minTokenIat` sehingga perubahan sandi/status langsung menggugurkan sesi lama.
- `src/lib/bridge.ts`:
  - Tambah helper `dispatchIdentitySync` dan `dispatchGlobalLogout` ke `RAHMA_BASE_URL` dan `DERBY_BASE_URL`, serta helper token SSO Phase 4 (`jti`, `canonical_role`, `division_code`, TTL 60s).
- `src/app/api/v1/bridge/identity-sync/route.ts` *(baru)*:
  - Endpoint `POST /api/v1/bridge/identity-sync` (gate Phase 4, HMAC + `ProcessedBridgeEvent`, `UPSERT` `User`, invalidasi sesi via `minTokenIat`/`pwdSig`).
- `src/app/api/auth/sso-handoff/route.ts` & `src/app/api/auth/sso-consume/route.ts`:
  - Upgrade Phase 4: anti-replay `SsoConsumedNonce`, sinkronisasi `canonicalRole`/`divisionCode`, cookie `HttpOnly` + `Secure`.
- `src/app/api/v1/auth/logout/route.ts` (dan alias `/api/auth/logout/route.ts` jika diperlukan): Dukung `?global=1` untuk Global Logout lintas armada.
- `src/app/api/v1/auth/register/route.ts`, `src/app/api/v1/auth/profile/route.ts`, `src/app/api/v1/admin/users/route.ts`: Picu `user.identity.synced` saat Phase 4 aktif.
- `src/app/api/health/route.ts`: Pastikan respons mencakup `{ ok, app: "PRESTON", phase }`.
- `src/components/GsiFleetAppSwitcher.tsx`, `src/components/AppShell.tsx`, `src/components/QuickCommandModal.tsx`:
  - Upgrade Switcher menjadi bento 9-titik di header/topbar + `Alt+G` + integrasi `Ctrl+K` / `⌘K` + badge peran lintas aplikasi + probe `/api/health` + Global Logout + `no-print`, hanya dirender jika `PRESTON_ROLLOUT_PHASE >= 4`.
- `tests/unit/` & `tests/integration/`: Tambah test dual-hash, canonical RBAC, Phase 4 gate, SSO anti-replay, dan identity-sync idempotency.

#### 3. DERBY (`E:\Kodingan\derby-repo` — Prisma + React 19 + Tailwind v4)
- `package.json`: Tambah dependency `bcryptjs` (dan `@types/bcryptjs` di `devDependencies`).
- `prisma/schema.prisma`:
  - Tambah enum `CanonicalRole`, tambah `canonicalRole`, `divisionCode`, `minTokenIat` pada `User`, dan model `SsoConsumedNonce`.
- `src/lib/canonical-rbac.ts` *(baru)*:
  - Helper `isPhase4Enabled()` (`Number(process.env.DERBY_ROLLOUT_PHASE ?? 1) >= 4`) dan pemetaan `CanonicalRole` $\leftrightarrow$ `Role` DERBY (`SUPER_ADMIN`, `HC_ADMIN`, `MENTOR`, `DIV_STAFF`, `INTERN`).
- `src/lib/security.ts` & `src/lib/guard.ts`:
  - Upgrade `verifyPassword` untuk dual-hash (`scrypt` + `bcryptjs`).
  - `guard.ts` memvalidasi `isActive`, `role`, `pwdSig`, dan `minTokenIat`.
- `src/lib/bridge.ts`:
  - Tambah helper `dispatchIdentitySync`, `dispatchGlobalLogout`, dan token SSO Phase 4 (`jti`, `canonical_role`, `division_code`, TTL 60s).
- `src/app/api/health/route.ts` *(baru)*: Endpoint `GET /api/health` seragam untuk Fleet health probe.
- `src/app/api/v1/bridge/identity-sync/route.ts` *(baru)*: Endpoint `POST /api/v1/bridge/identity-sync` (gate Phase 4, HMAC + `ProcessedBridgeEvent`, `UPSERT` `User`, invalidasi sesi).
- `src/app/api/auth/sso-handoff/route.ts` & `src/app/api/auth/sso-consume/route.ts`: Upgrade Phase 4 (anti-replay `SsoConsumedNonce`, sinkronisasi `canonicalRole`/`divisionCode`).
- `src/app/api/auth/logout/route.ts`: Dukung `?global=1` untuk Global Logout lintas armada.
- `src/app/api/auth/signup/route.ts` & `src/app/api/v1/workspace/avatar/route.ts`: Picu `user.identity.synced` saat Phase 4 aktif.
- `src/components/GsiFleetAppSwitcher.tsx` *(atau komponen header/AppShell DERBY)* & Command Palette `Ctrl+K` / `⌘K`:
  - Render bento 9-titik di topbar + `Alt+G` + integrasi `Ctrl+K` + badge peran lintas aplikasi + probe `/api/health` + Global Logout + `@media print` hidden, hanya saat `DERBY_ROLLOUT_PHASE >= 4`.
- `tests/unit/` & `tests/integration/`: Tambah test dual-hash, canonical RBAC, Phase 4 gate, SSO anti-replay, dan identity-sync idempotency.

---

## Phased Rollout & Verification Strategy

1. **Fase A — Fondasi Shared Contract & Dual-Hash**: Implementasi `canonical-rbac`, `isPhase4Enabled`, dan dual-hash `verifyPassword` + unit tests di ketiga repo.
2. **Fase B — Identity Sync & Global Logout**: Migrasi skema DB (SQL di RAHMA, Prisma di PRESTON & DERBY), implementasi `/api/v1/bridge/identity-sync`, `/api/auth/logout?global=1`, dan trigger pada mutasi user.
3. **Fase C — Seamless SSO & Anti-Replay**: Upgrade `/api/auth/sso-handoff` & `/api/auth/sso-consume` dengan `jti` nonce + `GET /api/health` seragam.
4. **Fase D — GSI Fleet App Switcher UI/UX**: Implementasi komponen UI seragam di Vanilla JS (RAHMA) dan React/Tailwind (PRESTON & DERBY) dengan `Alt+G`, `Ctrl+K`, health indicator, Light/Dark mode, dan `@media print`.
5. **Fase E — Verifikasi Lintas Repo**: Jalankan `typecheck` & `test` di ketiga repositori, serta verifikasi skenario `ROLLOUT_PHASE=3` (`403` + UI tersembunyi) dan `ROLLOUT_PHASE=4` end-to-end sesuai [quickstart.md](quickstart.md).

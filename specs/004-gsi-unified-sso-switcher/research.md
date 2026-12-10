# Research: GSI Unified SSO, Cross-App RBAC Sync & Fleet App Switcher (Phase 4)

**Feature**: `004-gsi-unified-sso-switcher` | **Date**: 2026-12-10  
**Scope**: Multi-Root Workspace (`rahma-kpi`, `preston-magang`, `derby-repo`)

---

## 1. Dual-Hash Password Verification (`scryptSync` + `bcryptjs`)

- **Decision**: Standarisasi verifikasi kata sandi di ketiga aplikasi agar menerima format `scrypt:` (maupun legacy `salt:hex` di RAHMA/DERBY) serta format bcrypt (`$2a$`, `$2b$`, `$2y$` dari PRESTON). Gunakan `node:crypto` (`scryptSync` + `timingSafeEqual`) untuk `scrypt` dan `bcryptjs` untuk verifikasi bcrypt.
- **Rationale**:
  - `RAHMA` (`src/lib/auth.js` / `src/db.js`) dan `DERBY` (`src/lib/security.ts`) menggunakan `crypto.scryptSync`, sedangkan `PRESTON` (`src/server/auth/jwt.ts`) menggunakan `bcryptjs`.
  - `bcryptjs` adalah implementasi pure-JS tanpa *native bindings*, sehingga aman dijalankan di Windows/Linux/Docker pada Node.js 20–22+ tanpa kompilasi `node-gyp`.
  - Saat sinkronisasi `user.identity.synced` mengirim `password_hash` + `pwd_sig`, penerima tidak perlu mengetahui plaintext kata sandi pengguna.
- **Alternatives Considered**:
  - Memaksa migrasi ulang seluruh hash ke satu algoritma saja: ditolak karena membutuhkan reset massal kata sandi pengguna yang sudah ada.

## 2. Feature Flag Isolation (`ROLLOUT_PHASE=4`)

- **Decision**: Setiap aplikasi membaca variabel lingkungan masing-masing (`RAHMA_ROLLOUT_PHASE`, `PRESTON_ROLLOUT_PHASE`, `DERBY_ROLLOUT_PHASE`) melalui helper terpusat `isPhase4Enabled()` (`Number(envValue ?? 0) >= 4`).
- **Rationale**:
  - Memastikan seluruh endpoint baru/upgrade Phase 4 (`/api/v1/bridge/identity-sync`, mode Phase 4 pada `/api/auth/sso-handoff`, `/api/auth/sso-consume`, `/api/auth/logout?global=1`) mengembalikan `HTTP 403` saat `ROLLOUT_PHASE < 4`.
  - Di UI, status rollout diekspos melalui endpoint konfigurasi publik aman (`/api/auth/config` atau prop SSR di `AppShell`) agar komponen **GSI Fleet App Switcher** tidak dirender saat fase $< 4$.
- **Alternatives Considered**:
  - Memisahkan branch kode tanpa feature flag: ditolak karena menyulitkan integrasi berkelanjutan dan bertentangan dengan syarat non-regresi Phase 1–3.

## 3. Canonical RBAC & Runtime Synchronization

- **Decision**: Menambahkan `canonical_role` dan `division_code` pada tabel/model pengguna di ketiga aplikasi, disertai modul pemetaan deterministik (`src/lib/canonical-rbac.{ts,js}`) yang dipanggil saat `identity-sync`, `sso-consume`, dan validasi sesi (`guard.ts` di PRESTON/DERBY serta `auth.js` di RAHMA).
- **Rationale**:
  - Memungkinkan 1 peran kanonik (`SYSTEM_ADMIN`, `EXECUTIVE_BOD`, `HC_OFFICER`, `DIVISION_MENTOR`, `DIV_STAFF`, `INTERN`) diterjemahkan konsisten ke peran lokal masing-masing aplikasi.
  - Pada RAHMA (`pg.Pool` tanpa Prisma), `canonical_role` dan `division_code` ditambahkan melalui `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` di `initDatabase()` (`src/db.js`).
  - Pada PRESTON & DERBY (Prisma ORM), ditambahkan ke `prisma/schema.prisma` sebagai enum/kolom nullable/default agar backward-compatible dengan data seed lama.
- **Alternatives Considered**:
  - Mengubah seluruh nama enum `Role` lokal di ketiga database: ditolak karena akan merusak puluhan route, test, dan query existing.

## 4. Anti-Replay SSO & Global Logout

- **Decision**:
  - Token SSO Phase 4 menggunakan payload JSON bertanda tangan `HMAC-SHA256` (`GSI_BRIDGE_SECRET`) dengan `jti` (UUID v4), `iat`, `exp` (+60 detik), `email`, `canonical_role`, `division_code`, `source_app`, dan `target_app`.
  - `GET /api/auth/sso-consume` mencatat `jti` ke store/tabel `sso_consumed_nonces` (dan menolak jika `jti` sudah ada).
  - `POST /api/auth/logout?global=1` mencabut sesi lokal (`jti` masuk daftar blokir / `pwdSig` dirotasi) lalu mengirim `user.session.revoked` ke `/api/v1/bridge/identity-sync` pada dua aplikasi lainnya.
- **Rationale**: Mencegah *replay attack* dalam jendela 60 detik dan menjamin keluar serentak di ketiga aplikasi.

## 5. Health Probe & UI Switcher Design (`/design-taste-frontend`)

- **Decision**: Menstandarisasi endpoint `GET /api/health` di ketiga aplikasi (`RAHMA`, `PRESTON`, `DERBY`) dengan respons `{ ok: true, app: "...", timestamp: "..." }` dan dukungan CORS/same-site atau proxy status ringan dari server/client agar popover **GSI Fleet App Switcher** menampilkan titik status *real-time* (`Online` hijau / `Offline` amber) tanpa memblokir interaksi UI.
- **Rationale**: Saat ini baru PRESTON yang memiliki `GET /api/health`; RAHMA belum punya dan DERBY memakai `/api/v1/projects/health`. Penyeragaman `/api/health` membuat probe Fleet identik di ketiga repo.

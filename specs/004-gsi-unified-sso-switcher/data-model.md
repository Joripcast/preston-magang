# Data Model: GSI Unified SSO, Cross-App RBAC Sync & Fleet App Switcher (Phase 4)

**Feature**: `004-gsi-unified-sso-switcher` | **Date**: 2026-12-10

---

## 1. Canonical Role & Division Enums

### `CanonicalRole`
- `SYSTEM_ADMIN`
- `EXECUTIVE_BOD`
- `HC_OFFICER`
- `DIVISION_MENTOR`
- `DIV_STAFF`
- `INTERN`

### `DivisionCode`
- `OPS` (Operations)
- `COM` (Commercial)
- `FIN` (Finance & Accounting)
- `HCGA` (Human Capital & General Affairs)
- `ITDT` (Digital Solution & IT)

### Mapping Matrix (`canonical_role` + `division_code` → Local Role)

| `canonical_role` | RAHMA (`users.role`) | PRESTON (`User.role`) | DERBY (`User.role`) |
|---|---|---|---|
| `SYSTEM_ADMIN` | `CPMD_ADMIN` | `ADMIN` | `SUPER_ADMIN` |
| `EXECUTIVE_BOD` | `EXECUTIVE` | `HR_MANAGER` | `HC_ADMIN` |
| `HC_OFFICER` | `DIV_LEADER` (`department = HCGA`) | `HRD` *(atau `HR_MANAGER` jika sudah set)* | `HC_ADMIN` |
| `DIVISION_MENTOR` | `DIV_LEADER` (`department = division_code`) | `MENTOR` | `MENTOR` |
| `DIV_STAFF` | `DIV_LEADER` (`department = division_code`) | `EMPLOYEE` | `DIV_STAFF` |
| `INTERN` | `INTERN_READONLY` *(akses terbatas dashboard publik internal)* | `INTERN` | `INTERN` |

---

## 2. Schema Changes per Repository

### A. RAHMA (`E:\Kodingan\rahma-kpi\src\db.js` — `pg.Pool` tanpa Prisma)

- **Tabel `users`**:
  - Tambah `canonical_role TEXT` (nullable/default dipetakan dari `role`).
  - Tambah `division_code TEXT` (nullable, diturunkan dari `departments.code` bila ada).
  - Tambah `avatar_url TEXT` (nullable, untuk sinkronisasi avatar lintas aplikasi).
  - Tambah `is_active BOOLEAN NOT NULL DEFAULT true`.
  - Tambah `pwd_sig TEXT` (16-char fingerprint untuk invalidasi sesi saat sandi/status berubah).
- **Tabel `processed_bridge_events`** *(baru di RAHMA)*:
  - `event_id TEXT PRIMARY KEY`
  - `source TEXT NOT NULL`
  - `event_type TEXT NOT NULL`
  - `processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`
- **Tabel `sso_consumed_nonces`** *(atau in-memory + DB fallback)*:
  - `jti TEXT PRIMARY KEY`
  - `email TEXT NOT NULL`
  - `expires_at TIMESTAMPTZ NOT NULL`
- **Tabel `revoked_sessions`** *(opsional persisten / melengkapi `revokedSessionJtis` di `auth.js`)*:
  - `jti TEXT PRIMARY KEY`
  - `revoked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`

### B. PRESTON (`E:\Kodingan\preston-magang\prisma\schema.prisma`)

- **Model `User`**:
  - Tambah `canonicalRole CanonicalRole? @map("canonical_role")`
  - Tambah `divisionCode DivisionCode? @map("division_code")`
  - Tambah `pwdSig String? @map("pwd_sig") @db.VarChar(32)`
  - Tambah `minTokenIat BigInt? @map("min_token_iat")` (epoch ms/detik untuk menggugurkan seluruh JWT lama seketika saat password/isActive berubah atau global logout!)
- **Model `SsoConsumedNonce`**:
  - `jti String @id @db.VarChar(64)`
  - `email String @db.VarChar(255)`
  - `expiresAt DateTime @map("expires_at") @db.Timestamptz(6)`
- *(Tabel `ProcessedBridgeEvent` dan `OutboxEvent` sudah tersedia di `prisma/schema.prisma`.)*

### C. DERBY (`E:\Kodingan\derby-repo\prisma\schema.prisma`)

- **Model `User`**:
  - Tambah `canonicalRole CanonicalRole? @map("canonical_role")`
  - Tambah `divisionCode DivisionCode? @map("division_code")`
  - Tambah `minTokenIat BigInt? @map("min_token_iat")`
  - *(Kolom `pwdSig`, `avatarUrl`, `isActive` sudah tersedia di `prisma/schema.prisma` DERBY.)*
- **Model `SsoConsumedNonce`**:
  - `jti String @id @db.VarChar(64)`
  - `email String @db.VarChar(255)`
  - `expiresAt DateTime @map("expires_at") @db.Timestamptz(6)`
- *(Model `ProcessedBridgeEvent` dan `OutboxEvent` sudah tersedia di `prisma/schema.prisma` DERBY.)*

---

## 3. State & Validation Rules

1. **Email Normalization**: Semua operasi `UPSERT` dan lookup `User` wajib melakukan `email.trim().toLowerCase()`.
2. **Password Hash Prefix**:
   - Format bcrypt: diawali `$2a$`, `$2b$`, atau `$2y$`.
   - Format scrypt: diawali `scrypt:` (`scrypt:<salt>:<hex>`) atau legacy `<32-hex-salt>:<128-hex-derived>`.
3. **Session Invalidation**:
   - Setiap kali `password_hash` berubah atau `is_active` menjadi `false`, `pwd_sig` diperbarui dan `min_token_iat` diset ke `Date.now()`; `guard.ts` / `auth.js` menolak token dengan `iat < min_token_iat` atau `pwdSig !== user.pwdSig`.

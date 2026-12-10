# Interface Contracts: GSI Unified SSO & Identity Sync (Phase 4)

Seluruh endpoint Phase 4 di bawah ini **wajib memeriksa `ROLLOUT_PHASE >= 4`** (`RAHMA_ROLLOUT_PHASE`, `PRESTON_ROLLOUT_PHASE`, `DERBY_ROLLOUT_PHASE`). Jika `< 4`, server mengembalikan `HTTP 403 Forbidden`.

---

## 1. `POST /api/v1/bridge/identity-sync`

Menerima event sinkronisasi identitas atau pencabutan sesi antar aplikasi GSI Fleet.

- **Headers Wajib**:
  - `X-GSI-Source`: `"RAHMA" | "PRESTON" | "DERBY"`
  - `X-GSI-Timestamp`: Unix epoch seconds (toleransi maksimal $\pm 300$ detik)
  - `X-GSI-Event-Id`: UUID v4 unik untuk idempotensi (`processed_bridge_events`)
  - `X-GSI-Signature`: `HMAC-SHA256(GSI_BRIDGE_SECRET, "${timestamp}.${eventId}.${rawBody}")`

- **Payload `user.identity.synced`**:
```json
{
  "eventType": "user.identity.synced",
  "user": {
    "email": "staff.hc@gsi.co.id",
    "fullName": "Sari Wijaya (Staff HC)",
    "passwordHash": "$2b$10$...",
    "pwdSig": "a1b2c3d4e5f60718",
    "canonicalRole": "HC_OFFICER",
    "divisionCode": "HCGA",
    "avatarUrl": null,
    "isActive": true,
    "invalidateSessions": true
  }
}
```

- **Payload `user.session.revoked`**:
```json
{
  "eventType": "user.session.revoked",
  "user": {
    "email": "staff.hc@gsi.co.id",
    "revokedAt": 1796900000000
  }
}
```

- **Responses**:
  - `200 OK`: `{ "success": true, "data": { "idempotent": false, "email": "...", "localRole": "..." } }`
  - `200 OK` (duplikat `X-GSI-Event-Id`): `{ "success": true, "data": { "idempotent": true } }`
  - `401 Unauthorized`: Signature tidak valid / timestamp kedaluwarsa (`> 300s`).
  - `403 Forbidden`: `ROLLOUT_PHASE < 4`.

---

## 2. `POST /api/auth/sso-handoff`

Menerbitkan URL SSO sekali pakai (TTL 60 detik) bagi pengguna yang sedang login.

- **Request Body**: `{ "targetApp": "RAHMA" | "PRESTON" | "DERBY" }` *(mendukung alias `target` untuk kompatibilitas Phase 3)*
- **Token Claims** (ditandatangani `HMAC-SHA256` dengan `GSI_BRIDGE_SECRET`):
  - `jti`: UUID v4 nonce
  - `email`: string
  - `canonical_role`: `CanonicalRole`
  - `division_code`: `DivisionCode | null`
  - `source_app`: `"RAHMA" | "PRESTON" | "DERBY"`
  - `target_app`: `"RAHMA" | "PRESTON" | "DERBY"`
  - `iat`, `exp`: `iat + 60` (detik)
- **Response `200 OK`**: `{ "success": true, "data": { "url": "http://localhost:3001/api/auth/sso-consume?token=...", "expiresInSeconds": 60 } }`

---

## 3. `GET /api/auth/sso-consume?token=...`

Memverifikasi token SSO 60 detik, mencatat `jti` ke `sso_consumed_nonces` (anti-replay), menyinkronkan peran/profil lokal, menyetel cookie sesi `HttpOnly` (+ `Secure` di HTTPS), lalu mengarahkan ke workspace utama sesuai peran.

- **Errors**:
  - `401 Unauthorized`: Token invalid, kedaluwarsa (`> 60s`), `target_app` tidak sesuai, `jti` sudah pernah dipakai, atau akun `isActive === false`.
  - `403 Forbidden`: `ROLLOUT_PHASE < 4`.

---

## 4. `POST /api/auth/logout?global=1`

- Tanpa `?global=1`: Mencabut sesi lokal saja (perilaku Phase 1–3 tetap terjaga).
- Dengan `?global=1` (dan `ROLLOUT_PHASE >= 4`): Mencabut sesi lokal (`jti` / `min_token_iat`) sekaligus mengirim `user.session.revoked` ke dua aplikasi lainnya.

---

## 5. `GET /api/health`

Endpoint seragam di **RAHMA**, **PRESTON**, dan **DERBY** untuk probe status **GSI Fleet App Switcher**:
- **Response `200 OK`**: `{ "ok": true, "app": "RAHMA" | "PRESTON" | "DERBY", "phase": 4, "timestamp": "..." }`

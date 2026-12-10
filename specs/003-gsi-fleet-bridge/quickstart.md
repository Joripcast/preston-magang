# Quickstart & Validation Guide: GSI Fleet Bridge (`003-gsi-fleet-bridge`)

## 1. Prasyarat Environment
Pastikan `.env` memuat variabel berikut (lihat [`.env.example`](../../.env.example)):
- `GSI_BRIDGE_SECRET` (minimal 32 karakter)
- `DERBY_BASE_URL` (contoh: `http://localhost:3001`)
- `RAHMA_BASE_URL` (contoh: `http://localhost:3456`)

## 2. Sinkronisasi Skema Database
```powershell
npx prisma db push
npx prisma generate
```

## 3. Verifikasi Otomatis (Unit, Integrasi & Build)
```powershell
npm run typecheck
npm test
npm run build
```

Cakupan pengujian khusus bridge:
- [tests/unit/bridge-security.test.ts](../../tests/unit/bridge-security.test.ts): penandatanganan & verifikasi HMAC-SHA256, toleransi timestamp 5 menit, dan token SSO 60 detik.
- [tests/integration/gsi-fleet-bridge.test.ts](../../tests/integration/gsi-fleet-bridge.test.ts): `POST /api/v1/bridge/clearance` (`401` signature invalid, `200` update `exitClearanceStatus = "CLEARED"`, kartu Kanban serah terima menjadi `DONE`, log `audit_events`, idempotensi `X-GSI-Event-Id`), serta `POST /api/auth/sso-handoff` + `GET /api/auth/sso-consume`.

## 4. Uji Manual UI
1. Jalankan `npm run dev` dan masuk di `http://localhost:3000/login`.
2. Periksa **GSI Fleet Switcher** di sidebar kiri menampilkan **RAHMA** (`#0084D1`), **PRESTON** (`#0A7B83` aktif), dan **DERBY** (`#D97706`).
3. Klik **RAHMA** atau **DERBY** untuk menguji pembuatan URL `/api/auth/sso-consume?token=...` berdurasi 60 detik.

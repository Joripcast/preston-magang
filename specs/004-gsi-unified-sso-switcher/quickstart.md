# Quickstart & Validation Guide: GSI Unified SSO & Fleet Switcher (Phase 4)

**Feature**: `004-gsi-unified-sso-switcher`

## 1. Konfigurasi Environment (`.env` di Ketiga Repo)

Pastikan variabel berikut diset seragam pada `rahma-kpi/.env`, `preston-magang/.env`, dan `derby-repo/.env`:

```env
GSI_BRIDGE_SECRET="gsi-fleet-shared-bridge-secret-min-32-chars"
RAHMA_BASE_URL="http://localhost:3456"
PRESTON_BASE_URL="http://localhost:3000"
DERBY_BASE_URL="http://localhost:3001"

# Aktifkan Phase 4 di masing-masing repo:
RAHMA_ROLLOUT_PHASE="4"
PRESTON_ROLLOUT_PHASE="4"
DERBY_ROLLOUT_PHASE="4"
```

## 2. Verifikasi Phase 4 Gate (`ROLLOUT_PHASE < 4`)

1. Set `*_ROLLOUT_PHASE=3` di salah satu repo.
2. Buka workspace UI: tombol bento **GSI Fleet App Switcher** tidak muncul.
3. Panggil `POST /api/v1/bridge/identity-sync` atau `POST /api/auth/logout?global=1`: server mengembalikan `HTTP 403`.

## 3. Verifikasi End-to-End Phase 4 (`ROLLOUT_PHASE = 4`)

1. Jalankan ketiga server:
   - RAHMA: `npm run dev` (`http://localhost:3456`)
   - PRESTON: `npm run dev` (`http://localhost:3000`)
   - DERBY: `npm run dev` (`http://localhost:3001`)
2. Login di PRESTON, ubah kata sandi melalui **Pengaturan Akun**, lalu coba login di RAHMA dan DERBY dengan kata sandi baru (verifikasi dual-hash).
3. Tekan `Alt+G` pada topbar atau `Ctrl+K` di PRESTON/DERBY, pilih aplikasi tujuan di **GSI Fleet App Switcher**, dan pastikan langsung masuk ke workspace tujuan tanpa login ulang.
4. Uji coba replay URL `/api/auth/sso-consume?token=...` yang sama untuk kedua kalinya: pastikan ditolak dengan `HTTP 401`.
5. Klik **Global Logout** di popover switcher: pastikan sesi di ketiga aplikasi tercabut serentak.

## 4. Menjalankan Suite Pengujian Otomatis

- **PRESTON**: `cd e:\Kodingan\preston-magang && npm run typecheck && npm test`
- **DERBY**: `cd e:\Kodingan\derby-repo && npm run typecheck && npm test`
- **RAHMA**: `cd e:\Kodingan\rahma-kpi && npm test`

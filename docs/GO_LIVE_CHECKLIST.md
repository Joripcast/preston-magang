# PRESTON — Checklist & Runbook Go-Live Produksi

Dokumen ini merangkum konfigurasi siap-produksi yang telah disiapkan di repositori serta langkah singkat saat memindahkan aplikasi ke server produksi.

## 1. Environment & Rahasia Produksi
- Salin [`.env.production.example`](../.env.production.example) menjadi `.env` di server produksi.
- Pastikan `NEXT_PUBLIC_ENABLE_DEMO_LOGIN="false"` agar kartu **Akun Demo Simulasi** tidak tampil di halaman login produksi (sudah diterapkan di `.env` dan `docker-compose.prod.yml`).
- Isi **`JWT_SECRET`** secara manual dengan string acak minimal 32 karakter (misalnya dari `openssl rand -base64 48`).

## 2. Database PostgreSQL & Akun Seed
- Arahkan `DATABASE_URL` ke PostgreSQL produksi, lalu jalankan migrasi skema:
  ```bash
  npx prisma migrate deploy
  ```
- `prisma/seed.ts` kini **otomatis memblokir** pembuatan akun dev (`Preston@2026!`) apabila `NODE_ENV=production`.
- Untuk memeriksa, menonaktifkan, atau mengacak kata sandi akun development yang masih memakai `Preston@2026!`:
  ```bash
  # Cek akun yang masih memakai sandi development
  npm run prod:harden-users

  # Nonaktifkan akun development (isActive = false)
  npm run prod:harden-users -- --deactivate

  # Atau acak kata sandi akun development secara kriptografis
  npm run prod:harden-users -- --rotate
  ```

## 3. Storage & Integrasi Eksternal
- **Penyimpanan Lokal Persistent:** Jika memakai `STORAGE_PROVIDER="LOCAL"`, `docker-compose.prod.yml` sudah memasang volume persistent `preston_storage` pada `/app/storage` (`STORAGE_ROOT="/app/storage"`).
- **SharePoint (Opsional):** Ubah `STORAGE_PROVIDER="SHAREPOINT"` dan isi `AZURE_TENANT_ID`, `AZURE_CLIENT_ID`, `AZURE_CLIENT_SECRET`, `SHAREPOINT_SITE_ID`, `SHAREPOINT_DRIVE_ID`, `SHAREPOINT_BASE_FOLDER`.
- **PrivyID (Opsional):** Ubah `SIGNATURE_PROVIDER="PRIVY"` dan isi `PRIVY_API_URL` serta `PRIVY_API_KEY`.
- **Outbox Webhook (Opsional):** Isi `WEBHOOK_NOTIFICATION_URL` dan jadwalkan [`deploy/outbox-cron.sh`](../deploy/outbox-cron.sh) (Linux cron) atau [`deploy/outbox-cron.ps1`](../deploy/outbox-cron.ps1) (Windows Task Scheduler) setiap 1–5 menit.

## 4. HTTPS Reverse Proxy & Monitoring
- Gunakan [`Dockerfile`](../Dockerfile) dan [`docker-compose.prod.yml`](../docker-compose.prod.yml) untuk menjalankan kontainer produksi.
- Pasang [`deploy/nginx.conf`](../deploy/nginx.conf) di depan port `127.0.0.1:3000` dengan sertifikat TLS/SSL valid.
- Pantau kesehatan PostgreSQL dan storage melalui endpoint `GET /api/health`.

# PRESTON — Pusat Rekrutmen, E-Dokumen, Kanban Tugas & Otomasi Nirkertas

Aplikasi web **PRESTON** bagi **PT Global Service Indonesia (GSI — Digital Solution / Human Capital)** untuk mengelola rekrutmen dan administrasi pemagang secara nirkertas (*paperless*), menghilangkan duplikasi entri data, mengunci integritas kontrak pasca-persetujuan, serta mengelola delegasi tugas Kanban dan repositori *Knowledge Transfer*.

---

## Fitur Utama

1. **Homepage Interaktif & Simulasi Langsung (`/`)**
   - Dilengkapi latar **Aurora Borealis**, *app-frame* pratinjau workspace 3-tab, serta pintasan **Beranda** dari seluruh halaman aplikasi.
   - **Simulasi 01 (Alur Kontrak & Audit Trail):** Uji skenario kandidat *Diterima* hingga kontrak terkunci (`LOCKED`) dan ditandatangani, atau skenario *Tidak Lolos* yang terblokir otomatis (`422`).
   - **Simulasi 02 (Kanban, Peran Mentor/Pemagang, Warna HEX & Mode Polosan):** Uji *drag-and-drop* antar kolom, gerbang validasi Ad-Hoc Mentor, pergantian peran *Mentor* vs *Pemagang*, warna HEX dengan kontras WCAG, serta cetak hemat tinta.
   - **Simulasi 03 (Matriks Hak Akses):** Eksplorasi wewenang 6 peran (`HRD`, `HR_MANAGER`, `MENTOR`, `INTERN`, `EMPLOYEE`, `ADMIN`).
2. **Input Data Satu Kali & Otomasi Dokumen (`Kandidat → Offering Letter → Kontrak`)**
   - Data kandidat diinput satu kali pada `/candidates` dan otomatis mengalir ke Offering Letter (`/offering-letters`) serta Kontrak Magang (`/contracts`).
   - Persetujuan oleh `HR_MANAGER` langsung mengunci dokumen (`LOCKED`) di level API sehingga bebas manipulasi.
3. **Standalone Signing, Ekspor PDF & Mode Polosan**
   - Pembuatan PDF otomatis melalui `@react-pdf/renderer`, validasi unggah PDF bertanda tangan (maksimal `10 MB`, MIME `application/pdf` & header `%PDF-`), serta cetak `@media print` hemat tinta (*Mode Polosan*).
4. **Kanban Board & Delegasi Tugas Ad-Hoc (`/tasks`)**
   - Papan 5 kolom (`BACKLOG`, `TODO`, `IN_PROGRESS`, `IN_REVIEW`, `DONE`) + kolom antrean validasi Mentor (`PENDING_VALIDATION`).
   - Pemilih warna **HEX Draggable** (`#RRGGBB`) dengan kalkulasi kontras teks WCAG otomatis untuk Light & Dark Mode.
   - Toggle tampilan **Kanban / List**, ringkasan beban kerja (*Workload Balance*), dan riwayat `audit_events` pada modal detail tugas.
5. **Pengaturan Akun, Foto Profil, Tampilan & Navigasi Cepat (QoL)**
   - Klik kartu profil di sidebar untuk membuka **Pengaturan Akun & Ruang Kerja**: unggah/reset foto avatar (tersimpan per akun di PostgreSQL), ubah nama/jabatan, ubah email/kata sandi, pilih **Light Mode** atau **Dark Mode**, serta ekspor cadangan profil `.JSON`.
   - Tekan **`Ctrl+K` / `⌘K`** (atau klik **Cari Cepat** di sidebar) untuk membuka *Command Palette* guna melompat ke halaman apa saja, mengganti tema, menyalin email sesi, atau keluar dengan keyboard.
   - Dilengkapi indikator peringatan saat koneksi jaringan terputus (*offline*) dan tombol kembali ke atas otomatis saat scroll.
6. **Analitik HC, Early Warning & Repositori Knowledge Transfer**
   - Dashboard analitik (`/analytics`) dengan rasio konversi, rata-rata SLA, dan daftar *Early Warning* kontrak berakhir $\le 30$ hari (klik nama peserta untuk melihat modal detail komprehensif).
   - Repositori *Knowledge Transfer* (`/archives`) untuk menelusuri dan mengarsipkan hasil riset/proyek pemagang.

---

## Arsitektur & Kesiapan Produksi

- **Separation of Core & Integration Layer:** Adapter terpisah untuk penyimpanan (`LocalStorageAdapter` & `SharePointStorageAdapter` via Microsoft Graph API), tanda tangan (`ManualSignatureService` & `PrivySignatureService`), dan notifikasi (`WebhookNotificationService` & `OutboxWorkerService`).
- **Keamanan & Hardening:** Fail-fast `JWT_SECRET` di produksi, cookie `httpOnly` + `secure`, validasi status aktif akun (`isActive`) + sinkronisasi peran dengan cache 15 detik pada `guard.ts`, security headers global (`nosniff`, `SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy`), *sliding-window rate limiter*, serta penyembunyian panel demo di `NODE_ENV=production`.
- **Optimasi Performa:** `optimizePackageImports` untuk `lucide-react`, kompresi aktif, serta optimasi aset gambar melalui `next/image` (`<Image />`).
- **Operasional & Monitoring:** Endpoint `GET /api/health` (cek PostgreSQL & StorageAdapter), `POST /api/v1/admin/outbox/process`, `ComplianceRouterService` untuk jalur `GSI_REGULER`, `MBKM`, dan `KEMNAKER`, serta **GSI Fleet Bridge** (`HMAC-SHA256` outbox ke DERBY & RAHMA, endpoint `/api/v1/bridge/clearance`, SSO Handoff & App Switcher).
- **RBAC Terpusat:** Definisi peran, rute beranda, navigasi sidebar, dan proteksi akses halaman dikelola terpusat di `src/lib/rbac.ts`.

---

## Tech Stack

- **Framework:** Next.js 15 (App Router), React 19, TypeScript
- **Styling:** Tailwind CSS v4, Design System **RAHMA (Revisi)** + Font **Figtree** & **IBM Plex Mono** (Light & Dark Mode)
- **Database & ORM:** PostgreSQL + Prisma ORM
- **Auth & Validation:** JWT (`jose`), `bcryptjs`, `zod`
- **PDF & Testing:** `@react-pdf/renderer`, Vitest

---

## Cara Menjalankan Secara Lokal

### 1. Prasyarat
- Node.js 20 LTS+
- PostgreSQL 16+

### 2. Instalasi & Konfigurasi
```bash
npm install
cp .env.example .env
```
Sesuaikan `DATABASE_URL`, `JWT_SECRET`, `STORAGE_ROOT`, dan `STORAGE_PROVIDER` di file `.env`.

### 3. Migrasi & Seed Database
```bash
npx prisma db push
npx prisma generate
npm run db:seed
```

### 4. Jalankan Server Development atau Build Produksi
```bash
# Development
npm run dev

# Build & Jalankan Produksi
npm run build
npm run start
```
Buka `http://localhost:3000` untuk Homepage Interaktif atau `http://localhost:3000/login` untuk masuk.

### 5. Tata Cara Login, Signup & STAFFORD SSO (Phase 4)
1. **Login via STAFFORD SSO (saat `PRESTON_ROLLOUT_PHASE=4` & `STAFFORD_BASE_URL` aktif):**
   - Buka `http://localhost:3000/login` lalu klik tombol **"Masuk dengan STAFFORD (GSI Single Sign-On)"** (`#4338CA`).
   - Browser diarahkan ke `STAFFORD` (`http://localhost:3002/api/sso/authorize?client_id=PRESTON&redirect_uri=...`) lalu kembali ke `/api/auth/sso-callback` dengan token sekali pakai berumur 60 detik.
2. **Login Lokal (`/login`):**
   - Masukkan email dan kata sandi; PRESTON mendukung verifikasi hash ganda (`scryptSync` maupun `bcryptjs`) sehingga kredensial yang disinkronkan dari STAFFORD, RAHMA, atau DERBY langsung valid.
3. **Signup / Pembuatan Akun Baru:**
   - **Pendaftaran Mandiri (`/register`):** Tersedia untuk pendaftaran akun karyawan/pemagang (sesuai kebijakan aktivasi lingkungan).
   - **Otomatis dari Rekrutmen:** Saat `HRD` menetapkan kandidat berstatus `DITERIMA` di `/candidates`, akun `INTERN` otomatis dibuat.
   - **Sinkronisasi Terpusat:** Akun yang dibuat/diubah di **STAFFORD Role Directory** (`:3002/directory`) otomatis disinkronkan ke PRESTON via `POST /api/v1/bridge/identity-sync`.
4. **GSI Fleet App Switcher & Global Logout:**
   - Gunakan tombol **GSI Fleet App Switcher** (`Alt+Shift+G`) atau *Command Palette* (`Ctrl+K` / `⌘K`) untuk berpindah ke **RAHMA**, **DERBY**, atau **STAFFORD** tanpa login ulang, serta opsi **Keluar Global** (`POST /api/auth/logout?global=1`).

---

## Deployment & Go-Live Produksi

1. **Environment Produksi:** Salin `.env.production.example` menjadi `.env` di server produksi, isi `DATABASE_URL` dan **`JWT_SECRET`** (acak minimal 32 karakter), serta pastikan `NEXT_PUBLIC_ENABLE_DEMO_LOGIN="false"`.
2. **Migrasi & Hardening Akun Seed:**
   ```bash
   npx prisma migrate deploy
   npm run prod:harden-users            # Cek akun yang masih memakai sandi dev
   npm run prod:harden-users -- --deactivate   # Nonaktifkan akun dev (atau --rotate)
   ```
   *(Catatan: `prisma/seed.ts` otomatis diblokir saat `NODE_ENV=production` kecuali `ALLOW_DEV_SEED=true`.)*
3. **Docker, Reverse Proxy HTTPS & Outbox Cron:**
   - Jalankan aplikasi dan PostgreSQL dengan `docker compose -f docker-compose.prod.yml up -d --build` (volume persistent `preston_storage` di `/app/storage` & healthcheck `/api/health`).
   - Pasang `deploy/nginx.conf` untuk terminasi TLS/HTTPS, dan jadwalkan `deploy/outbox-cron.sh` / `deploy/outbox-cron.ps1` untuk memproses antrean `POST /api/v1/admin/outbox/process`.

---

## Pengujian & Verifikasi

```bash
# Cek tipe TypeScript
npm run typecheck

# Jalankan seluruh unit & integration test (Vitest)
# Pastikan DATABASE_URL di .env mengarah ke PostgreSQL lokal (localhost:5432) saat uji di host
npm test
```

---

## Dokumentasi Terkait

- **Backlog & Roadmap Produk:** [BACKLOG.md](BACKLOG.md)
- **Panduan Pengguna (Markdown):** [docs/USER_MANUAL.md](docs/USER_MANUAL.md)
- **Panduan Pengguna (PDF Manual):** [docs/PRESTON_USER_MANUAL.pdf](docs/PRESTON_USER_MANUAL.pdf) *(generate ulang via `npx tsx scripts/generate-manual-pdf.tsx`)*
- **Checklist & Runbook Go-Live:** [docs/GO_LIVE_CHECKLIST.md](docs/GO_LIVE_CHECKLIST.md)
- **Akun Dummy & Skenario Uji:** [docs/DUMMY_ACCOUNTS.md](docs/DUMMY_ACCOUNTS.md)
- **Design Guideline (RAHMA + Figtree):** [docs/DESIGN_GUIDELINE.md](docs/DESIGN_GUIDELINE.md)
- **Spesifikasi MVP v1:** [specs/001-preston-mvp-v1/spec.md](specs/001-preston-mvp-v1/spec.md)
- **Spesifikasi Modul Kanban (`002`):** [specs/002-preston-kanban-tasks/spec.md](specs/002-preston-kanban-tasks/spec.md)
- **Spesifikasi GSI Fleet Bridge (`003`):** [specs/003-gsi-fleet-bridge/spec.md](specs/003-gsi-fleet-bridge/spec.md)

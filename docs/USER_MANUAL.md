# Panduan Pengguna — PRESTON

**PRESTON** (*Pusat Rekrutmen, E-Dokumen, Sistem Tugas, dan Otomasi Nirkertas*) adalah aplikasi web internal **PT Global Service Indonesia (GSI — Digital Solution / Human Capital)** untuk mengelola siklus magang dari wawancara kandidat hingga arsip proyek akhir.

> Versi PDF siap cetak tersedia di [docs/PRESTON_USER_MANUAL.pdf](PRESTON_USER_MANUAL.pdf) dan dapat dibuat ulang melalui `npx tsx scripts/generate-manual-pdf.tsx`.

---

## 1. Akses & Peran Pengguna (RBAC)

Konfigurasi hak akses dikelola terpusat di `src/lib/rbac.ts`. Setiap pengguna diarahkan otomatis ke workspace sesuai perannya setelah masuk di `/login`:

| Peran (`Role`) | Label | Halaman Utama | Wewenang Utama |
|----------------|-------|---------------|----------------|
| `HRD` | Staff HC | `/candidates` | Input kandidat & C1, keputusan `DITERIMA`/`DITOLAK`, buat draf `SO1` & `PKWT`, ajukan approval, verifikasi TTD |
| `HR_MANAGER` | Head HC | `/analytics` | Review `SO1` & `PKWT`, *Approve* (memicu `LOCKED`), *Reject* dengan `notes`, Executive Analytics Dashboard |
| `MENTOR` | Tech Mentor | `/mentor` | Pantau pemagang binaan, set `final_archive_url`, validasi tugas Ad-Hoc, atur warna HEX Kanban |
| `EMPLOYEE` | Staff Operasional | `/tasks` | Ajukan tugas Ad-Hoc lintas divisi (`PENDING_VALIDATION`) ke papan Kanban pemagang |
| `INTERN` | Pemagang | `/intern` | Unduh PDF `SO1`/`PKWT`, unggah PDF bertanda tangan, kerjakan tugas Kanban |
| `ADMIN` | IT Admin | `/admin` | Manajemen user & role, konfigurasi jalur program (`/admin/tracks`), monitor `audit_events` & `StorageAdapter` |

Daftar lengkap akun pengujian lokal tersedia di [docs/DUMMY_ACCOUNTS.md](DUMMY_ACCOUNTS.md).

### Tata Cara Login, Signup & STAFFORD SSO (Phase 4)
1. **Masuk dengan STAFFORD SSO (`PRESTON_ROLLOUT_PHASE=4`):**
   - Buka `/login` lalu klik **"Masuk dengan STAFFORD (GSI Single Sign-On)"**. Setelah autentikasi di `STAFFORD` (`:3002`), Anda langsung masuk ke workspace PRESTON melalui `/api/auth/sso-callback`.
2. **Login Lokal (`/login`):**
   - Masukkan email dan kata sandi. PRESTON mendukung verifikasi hash ganda (`scryptSync` & `bcryptjs`) lintas ekosistem GSI.
3. **Signup / Pembuatan Akun Baru:**
   - Akun baru dapat dibuat melalui halaman `/register`, otomatis saat kandidat diputuskan `DITERIMA` oleh `HRD` pada `/candidates`, atau disinkronkan otomatis dari **STAFFORD Role Directory** (`:3002/directory`) melalui `/api/v1/bridge/identity-sync`.
4. **App Switcher & Global Logout:**
   - Tekan `Alt+Shift+G` (atau `Ctrl+K` / `⌘K`) untuk berpindah ke **RAHMA**, **DERBY**, atau **STAFFORD** tanpa login ulang, serta gunakan **Keluar Global** untuk mencabut sesi di seluruh aplikasi.

---

## 2. Alur Rekrutmen & E-Dokumen (`C1 → SO1 → PKWT`)

1. **Input Kandidat & Keputusan C1 (`/candidates`)**:
   - `HRD` memasukkan data kandidat satu kali beserta hasil wawancara (`DITERIMA` atau `DITOLAK`).
   - Kandidat `DITERIMA` otomatis dibuatkan akun `INTERN`. Kandidat `DITOLAK` otomatis diblokir dari alur `SO1` (`422`).
2. **Offering Letter (`/offering-letters`)**:
   - `HRD` membuat draf `SO1` (data terisi otomatis dari C1) dan mengajukan ke `HR_MANAGER` (`PENDING_APPROVAL`).
   - `HR_MANAGER` menyetujui (`LOCKED`) atau menolak dengan catatan wajib (`REVISION_NEEDED`).
   - Setelah `LOCKED`, PDF dapat diunduh/dicetak (termasuk **Mode Polosan** hemat tinta) dan ditandatangani (`SIGNED`).
3. **Kontrak Magang (`/contracts`)**:
   - `PKWT` hanya dapat dibuat setelah `SO1` berstatus `SIGNED`.
   - Mengikuti siklus identik (`DRAFT → PENDING_APPROVAL → LOCKED → SIGNED`); dokumen `LOCKED` tidak dapat diubah oleh peran mana pun.

---

## 3. Papan Kanban & Delegasi Ad-Hoc (`/tasks`)

- **5 Kolom Utama**: `BACKLOG`, `TODO`, `IN_PROGRESS`, `IN_REVIEW`, `DONE`.
- **Gerbang Ad-Hoc (`PENDING_VALIDATION`)**: Tugas titipan dari `EMPLOYEE` masuk ke antrean validasi dan harus disetujui `MENTOR` sebelum masuk ke `TODO`.
- **Warna HEX & Tampilan**: `MENTOR` dan HC dapat mengatur warna kartu HEX dengan kalkulasi kontras WCAG otomatis. Tersedia tampilan **Kanban / List**, ringkasan beban kerja, dan ekspor PDF.

---

## 4. Analitik HC, Arsip & GSI Fleet Bridge

- **Analitik HC (`/analytics`)**: Rasio konversi rekrutmen, rata-rata SLA, dan daftar *Early Warning* kontrak berakhir $\le 30$ hari.
- **Arsip Pengetahuan (`/archives`)**: Repositori hasil riset dan laporan akhir pemagang (`final_archive_url`).
- **GSI Fleet App Switcher**: Pintasan SSO pada sidebar untuk berpindah antara **RAHMA**, **PRESTON**, dan **DERBY** tanpa login ulang.
- **Pintasan Cepat**: Tekan `Ctrl+K` / `⌘K` untuk membuka *Command Palette*, atau klik kartu profil di sidebar untuk mengubah avatar, kata sandi, tema Light/Dark, dan ekspor cadangan profil `.JSON`.

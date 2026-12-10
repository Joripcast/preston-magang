# Dokumentasi Akun Dummy PRESTON (Development & Testing)

Dokumen ini berisi daftar akun *seed* bawaan yang dibuat oleh [prisma/seed.ts](../prisma/seed.ts) untuk keperluan pengujian lokal dan demonstrasi alur kerja **PRESTON MVP v1** di PT Global Service Indonesia (GSI).

> **Peringatan Keamanan**: Seluruh akun di bawah ini menggunakan kata sandi standar development. Wajib ganti kata sandi atau nonaktifkan akun dummy sebelum deployment ke lingkungan produksi.

---

## Kredensial Login Standar

- **URL Login**: `http://localhost:3000/login`
- **URL Sign-Up Pemagang (`INTERN`)**: `http://localhost:3000/register`
- **Password Bawaan Semua Akun Dummy**: `Preston@2026!`

---

## 1. Akun Internal & Stakeholder GSI

| Role | Nama Lengkap | Email / Username | Password | Halaman Utama | Hak Akses Utama |
|------|--------------|------------------|----------|---------------|-----------------|
| `HRD` | Sari Wijaya (Staff HC) | `staff.hc@gsi.co.id` | `Preston@2026!` | `/candidates` | Input kandidat & C1, keputusan `DITERIMA`/`DITOLAK`, buat draf `SO1` & `PKWT`, ajukan approval, unggah/verifikasi TTD, analitik |
| `HR_MANAGER` | Budi Santoso (Head HC) | `head.hc@gsi.co.id` | `Preston@2026!` | `/analytics` | Review `SO1` & `PKWT`, *Approve* (memicu `LOCKED`), *Reject* dengan `notes`, Executive Analytics Dashboard |
| `MENTOR` | Andi Pratama (Tech Mentor) | `mentor.digital@gsi.co.id` | `Preston@2026!` | `/mentor` | Melihat daftar pemagang binaan divisi Digital Solution & set `final_archive_url` |
| `MENTOR` | Rina Kusuma (Data & AI Mentor) | `mentor.data@gsi.co.id` | `Preston@2026!` | `/mentor` | Melihat daftar pemagang binaan divisi Data & AI Analytics |
| `MENTOR` | Dimas Nugroho (Product & UI/UX Mentor) | `mentor.design@gsi.co.id` | `Preston@2026!` | `/mentor` | Melihat daftar pemagang binaan divisi Product & UI/UX Design |
| `MENTOR` | Hendra Wijaya (Cloud & Infra Mentor) | `mentor.infra@gsi.co.id` | `Preston@2026!` | `/mentor` | Melihat daftar pemagang binaan divisi Infrastructure & Cloud & validasi tugas ad-hoc |
| `EMPLOYEE` | Rizal Hidayat (Staff Operasional) | `employee.ops@gsi.co.id` | `Preston@2026!` | `/tasks` | Mengajukan permintaan tugas ad-hoc lintas divisi (`PENDING_VALIDATION`) ke papan Kanban pemagang |
| `ADMIN` | IT Administrator GSI | `admin@gsi.co.id` | `Preston@2026!` | `/admin` | Manajemen user & role, konfigurasi `program_tracks`, monitor `audit_events` & status `StorageAdapter` |

---

## 2. Akun Pemagang (`INTERN`) — Skenario Pengujian

Seluruh akun `INTERN` di bawah ini masuk ke halaman `/intern` menggunakan password `Preston@2026!`.

| Nama Peserta | Email / Username | Status C1 | Status SO1 | Status PKWT | Skenario yang Dapat Diuji |
|--------------|------------------|-----------|------------|-------------|---------------------------|
| Aulia Rahmawati | `aulia.rahmawati@itb.ac.id` | `DITERIMA` | `SIGNED` | `SIGNED` | Pemagang aktif; kontrak berakhir dalam **12 hari** (*Early Warning* & `finalArchiveUrl`) |
| Bagas Prakoso | `bagas.prakoso@ui.ac.id` | `DITERIMA` | `SIGNED` | `SIGNED` | Pemagang aktif; kontrak berakhir dalam **24 hari** (*Early Warning*) |
| Citra Lestari | `citra.lestari@ugm.ac.id` | `DITERIMA` | `SIGNED` | `LOCKED` | Siap mengunduh PDF `PKWT-2026-0103` dan mengunggah berkas bertanda tangan |
| Daffa Kurniawan | `daffa.kurniawan@its.ac.id` | `DITERIMA` | `SIGNED` | `PENDING_APPROVAL` | Menunggu persetujuan `HR_MANAGER` pada kontrak `PKWT-2026-0104` |
| Elena Sari | `elena.sari@binus.ac.id` | `DITERIMA` | `PENDING_SIGNATURE_VERIFICATION` | - | Sudah mengunggah PDF `SO1-2026-0105`, menunggu verifikasi `HRD` |
| Fajar Ramadhan | `fajar.ramadhan@telkomuniversity.ac.id` | `DITERIMA` | `REVISION_NEEDED` | - | Draf `SO1-2026-0106` dikembalikan manajer dengan catatan revisi |
| Gita Permata | `gita.permata@unpad.ac.id` | `DITERIMA` | `DRAFT` | - | Draf `SO1-2026-0107` siap diajukan oleh `HRD` |
| Hafiz Maulana | `hafiz.maulana@undip.ac.id` | `DITERIMA` | - | - | Lulus C1, siap dibuatkan draf `SO1` oleh `HRD` |

*(Catatan: Kandidat `Intan Maharani` (`DITOLAK`) dan `Joko Santoso` (`PENDING`) sengaja belum memiliki akun `INTERN` karena belum berstatus `DITERIMA`.)*

---

## Cara Menjalankan Ulang Seed

Jika database di-reset atau ingin memastikan seluruh akun dummy tersedia:

```bash
npm run db:seed
```

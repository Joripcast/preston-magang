# Product Backlog — PRESTON

Dokumen ini merangkum status implementasi dan rencana pengembangan **PRESTON (Pusat Rekrutmen, E-Dokumen, Sistem Tugas, dan Otomasi Nirkertas)** untuk **PT Global Service Indonesia (GSI — Digital Solution / Human Capital)**.

---

## Ringkasan Status Fitur

| Kode / Modul | Deskripsi | Status | Referensi Spesifikasi |
|--------------|-----------|--------|------------------------|
| `001-preston-mvp-v1` | Rekrutmen 1x input (`C1 → SO1 → PKWT/KONTRAK`), approval berjenjang, lock permanen, standalone PDF signing, analitik & audit outbox | **Done** | [specs/001-preston-mvp-v1/spec.md](specs/001-preston-mvp-v1/spec.md) |
| `002-preston-kanban-tasks` | Papan Kanban 5 kolom + `PENDING_VALIDATION`, delegasi Ad-Hoc `EMPLOYEE`, gerbang `MENTOR`, warna HEX WCAG, workload summary, ekspor PDF | **Done** | [specs/002-preston-kanban-tasks/spec.md](specs/002-preston-kanban-tasks/spec.md) |
| `003-gsi-fleet-bridge` | Integrasi `HMAC-SHA256` ke DERBY & RAHMA, outbox publisher, webhook `/api/v1/bridge/clearance`, SSO Handoff & GSI Fleet App Switcher | **Done** | [specs/003-gsi-fleet-bridge/spec.md](specs/003-gsi-fleet-bridge/spec.md) |
| `rbac-streamline` | Sentralisasi RBAC (`src/lib/rbac.ts`), proteksi rute halaman dashboard, dan penyeragaman akun uji | **Done** | [docs/DUMMY_ACCOUNTS.md](docs/DUMMY_ACCOUNTS.md) |

---

## Backlog Terjadwal (Fase Selanjutnya)

### Prioritas Tinggi (`P1`)

- [ ] **BL-001 · Manajemen Akun & Role di `/admin` (`ADMIN`)**
  - Tambah UI & endpoint `PATCH /api/v1/admin/users/[id]` untuk membuat user baru, mengubah `role`, memperbarui `email`, serta mengaktifkan/menonaktifkan akun (`isActive`) langsung dari halaman Administrasi Sistem.
- [ ] **BL-002 · Adapter SharePoint Produksi (`SharePointStorageAdapter`)**
  - Lengkapi integrasi Microsoft Graph API pada `SharePointStorageAdapter` dengan kredensial tenant produksi dan verifikasi healthcheck `/api/health`.
- [ ] **BL-003 · Integrasi Tanda Tangan Elektronik PrivyID (`PrivySignatureService`)**
  - Aktifkan pengiriman dokumen `LOCKED` ke PrivyID, callback webhook status `SIGNED`, dan penyimpanan `external_ref_id`.

### Prioritas Menengah (`P2`)

- [ ] **BL-004 · Aktivasi Jalur Program `MBKM` & `KEMNAKER`**
  - Terapkan validasi dokumen wajib dinamis (`SPTJM`, `LEARNING_AGREEMENT`, konversi SKS) sesuai konfigurasi `ComplianceRouterService` pada `/admin/tracks`.
- [ ] **BL-005 · Sinkronisasi HRIS Odoo (`OutboxWorkerService`)**
  - Hubungkan event `CONTRACT_SIGNED` dan data `odooUid` ke endpoint Odoo HRIS untuk sinkronisasi otomatis data pemagang aktif.
- [ ] **BL-006 · Notifikasi Email / Webhook Real-Time**
  - Tambah pengiriman notifikasi email/Teams saat `SO1`/`PKWT` menunggu persetujuan (`PENDING_APPROVAL`), ditolak (`REVISION_NEEDED`), atau kontrak mendekati H-30.

### Prioritas Rendah (`P3`)

- [ ] **BL-007 · Ekspor Laporan Analitik HC (CSV / Excel)**
  - Tambah tombol ekspor data konversi rekrutmen, SLA, dan daftar kontrak berakhir pada `/analytics`.
- [ ] **BL-008 · Filter & Pencarian Lanjutan pada Audit Outbox**
  - Tambah filter berdasarkan `eventType`, `processStatus`, dan rentang tanggal pada `/admin`.

---

## Konvensi Pembaruan Backlog

1. Setiap item baru wajib mencantumkan ID (`BL-XXX`), prioritas (`P1`/`P2`/`P3`), peran terkait, dan kriteria selesai yang terukur.
2. Saat item selesai diimplementasikan dan lolos `npm run typecheck` + `npm test`, ubah status checklist menjadi `[x]` atau pindahkan ke tabel **Ringkasan Status Fitur**.

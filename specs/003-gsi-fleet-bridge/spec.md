# Feature Specification: GSI Fleet Bridge (`003-gsi-fleet-bridge`)

**Feature Branch**: `003-gsi-fleet-bridge`
**Created**: 2026-12-10
**Status**: Active / Ready for Implementation
**Input**: Integrasi loosely-coupled antara **PRESTON** dengan **DERBY** (`DERBY_BASE_URL`) dan **RAHMA** (`RAHMA_BASE_URL`) menggunakan tanda tangan HMAC-SHA256, outbox event publisher, endpoint penerima clearance DERBY, serta SSO Handoff & GSI Fleet App Switcher.

## User Scenarios & Testing

### User Story 1 - Outbox Event Publishing ke DERBY & RAHMA (Priority: P1)
Sebagai sistem HC & Digital Solution, saat kontrak pemagang dikunci (`LOCKED`), saat radar Early Warning H-30 aktif, atau saat sinkronisasi KPI bulanan dipicu, PRESTON secara atomik menyimpan event ke tabel `outbox_events` dan mengirimkannya secara asinkron ke DERBY atau RAHMA dengan tanda tangan `HMAC-SHA256`.

**Independent Test**: Dapat diuji dengan mengunci kontrak, memicu radar H-30, serta memicu snapshot KPI bulanan, lalu memverifikasi record `outbox_events` dan header HTTP keluar (`X-GSI-Source`, `X-GSI-Timestamp`, `X-GSI-Event-Id`, `X-GSI-Signature`).

**Acceptance Scenarios**:
1. **Given** kontrak disetujui (`LOCKED`), **When** transaksi selesai, **Then** event `preston.contract.locked` tercatat di `outbox_events` berisi data pemagang, email korporat, divisi, mentor, dan jalur program (`GSI_REGULER` / `MBKM` / `KEMNAKER`) untuk dikirim ke `${DERBY_BASE_URL}/api/v1/bridge/handovers/provision`.
2. **Given** kontrak aktif berakhir dalam $\le 30$ hari, **When** radar Early Warning H-30 dijalankan, **Then** event `preston.contract.expiring_30d` berisi daftar tugas Kanban pemagang dikirim ke `${DERBY_BASE_URL}/api/v1/bridge/handovers/provision` (tanpa duplikasi untuk kontrak yang sama).
3. **Given** admin/scheduler memicu sinkronisasi KPI bulanan, **When** snapshot dihitung, **Then** event `preston.kpi.monthly_snapshot` (rasio konversi rekrutmen & rata-rata SLA kontrak) dikirim ke `${RAHMA_BASE_URL}/api/v1/bridge/kpi-sync` untuk divisi `HCGA`.

---

### User Story 2 - Penerimaan Exit-Clearance dari DERBY (Priority: P1)
Sebagai Mentor atau HRD, saat paket serah terima (*handover*) dikunci di DERBY, PRESTON menerima webhook `POST /api/v1/bridge/clearance` (`derby.handover.verified`), memperbarui status *exit-clearance* pemagang, menutup kartu Kanban serah terima menjadi `DONE`, dan mencatatnya ke `audit_events`.

**Independent Test**: Mengirim request `POST /api/v1/bridge/clearance` dengan signature HMAC-SHA256 valid, menguji penolakan signature tidak valid / timestamp kedaluwarsa (> 5 menit), dan menguji idempotensi `X-GSI-Event-Id` duplikat.

**Acceptance Scenarios**:
1. **Given** payload `derby.handover.verified` dengan signature HMAC-SHA256 valid dan timestamp $\le 5$ menit, **When** dikirim ke `POST /api/v1/bridge/clearance`, **Then** status exit-clearance pemagang diperbarui (`CLEARED`), tugas Kanban serah terima terkait ditutup menjadi `DONE`, event tercatat di `processed_bridge_events` dan `audit_events`.
2. **Given** `X-GSI-Event-Id` yang sama dikirim ulang, **When** endpoint dipanggil kembali, **Then** server mengembalikan `200 OK` dengan `idempotent: true` tanpa memproses ulang perubahan database.
3. **Given** signature salah atau timestamp $> 5$ menit, **When** endpoint dipanggil, **Then** server menolak dengan `401 Unauthorized`.

---

### User Story 3 - SSO Handoff & GSI Fleet App Switcher (Priority: P2)
Sebagai pengguna aktif PRESTON, saya dapat berpindah antar aplikasi **RAHMA** (`#0084D1`), **PRESTON** (`#0A7B83`), dan **DERBY** (`#D97706`) melalui **GSI Fleet App Switcher** pada sidebar tanpa login ulang.

**Independent Test**: Menguji `POST /api/auth/sso-handoff` menghasilkan URL bertoken HMAC-SHA256 (berlaku 60 detik) dan `GET /api/auth/sso-consume` memverifikasi token, mencocokkan email aktif pada DB, menyetel cookie sesi `preston_token`, dan mengarahkan ke workspace sesuai peran.

## Requirements

### Functional Requirements
- **FR-001**: `src/lib/bridge.ts` menyediakan penandatanganan & verifikasi `HMAC-SHA256` dengan `GSI_BRIDGE_SECRET`, toleransi `X-GSI-Timestamp` maksimum 5 menit (300 detik), `X-GSI-Source: PRESTON`, dan `X-GSI-Event-Id` (UUID).
- **FR-002**: Model `ProcessedBridgeEvent` dan `OutboxEvent` pada `prisma/schema.prisma`, serta kolom `exitClearanceStatus` & `exitClearedAt` pada `Intern`.
- **FR-003**: `OutboxWorkerService` menerbitkan `preston.contract.locked`, `preston.contract.expiring_30d`, dan `preston.kpi.monthly_snapshot` ke DERBY & RAHMA.
- **FR-004**: `POST /api/v1/bridge/clearance` memverifikasi HMAC + timestamp + idempotensi, memperbarui exit-clearance `Intern`, menutup tugas serah terima menjadi `DONE`, dan menulis `audit_events`.
- **FR-005**: `POST /api/auth/sso-handoff` dan `GET /api/auth/sso-consume` menyediakan SSO token 60 detik berbasis email aktif.
- **FR-006**: Komponen **GSI Fleet App Switcher** di sidebar `AppShell` bergaya Design System RAHMA dengan warna `#0084D1` (RAHMA), `#0A7B83` (PRESTON aktif), dan `#D97706` (DERBY).

## Success Criteria
- **SC-001**: Seluruh unit & integration tests Vitest untuk HMAC, idempotensi `ProcessedBridgeEvent`, perubahan status Kanban `DONE`, dan SSO handoff/consume lulus 100%.
- **SC-002**: `npm run typecheck` dan `npm run build` lulus tanpa error maupun warning.

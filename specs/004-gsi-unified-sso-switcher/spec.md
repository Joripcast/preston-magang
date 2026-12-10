# Feature Specification: GSI Unified SSO, Cross-App RBAC Sync & Fleet App Switcher (Phase 4)

**Feature Branch**: `004-gsi-unified-sso-switcher`  
**Created**: 2026-12-10  
**Status**: Draft  
**Organization**: PT Global Service Indonesia (GSI — Digital Solution / Human Capital / CPMD)  
**Scope**: Multi-Root Workspace (**RAHMA** `:3456`, **PRESTON** `:3000`, **DERBY** `:3001`)  
**Rollout Gate**: `RAHMA_ROLLOUT_PHASE=4`, `PRESTON_ROLLOUT_PHASE=4`, `DERBY_ROLLOUT_PHASE=4`  
**Product Classification**: `software` (`page-type="software"`, `site-kind="software"`)

---

## 1. Ringkasan Eksekutif & Konteks Arsitektur

Spesifikasi ini mendefinisikan **Phase 4** dari ekosistem **GSI Fleet Triad** agar pengguna di **RAHMA** (*KPI & Governance*, `#0084D1`), **PRESTON** (*Rekrutmen, Kontrak & Kanban*, `#0A7B83`), dan **DERBY** (*Knowledge & Handover Vault*, `#D97706`) memiliki:
1. **Satu Akun & Satu Kata Sandi Lintas Program** (*Dual-Hash Identity Sync* antara `scryptSync` di RAHMA dan `bcryptjs` di PRESTON/DERBY).
2. **Pemetaan RBAC Terpadu** (*Canonical GSI Role Matrix* berbasis `canonical_role` dan `division_code`).
3. **Seamless SSO Handoff & Global Logout** berbasis token `HMAC-SHA256` sekali pakai (TTL 60 detik, anti-replay nonce `jti`).
4. **GSI Fleet App Switcher UI/UX** yang seragam (bento 9-titik di topbar, pintasan `Alt+G`, integrasi `Ctrl+K` / `⌘K`, indikator health `/api/health`, lencana peran lintas aplikasi, Light & Night-Comfort Dark Mode, serta tersembunyi otomatis saat `@media print`).

Seluruh kapabilitas Phase 4 berada di bawah kendali feature flag lingkungan **`ROLLOUT_PHASE >= 4`** di masing-masing aplikasi. Jika `ROLLOUT_PHASE < 4`, endpoint bridge Phase 4 mengembalikan `HTTP 403` dan komponen Switcher tidak dirender di UI.

---

## 2. User Scenarios & Testing *(mandatory)*

### User Story 1 - Satu Akun & Satu Kata Sandi Lintas Program (Priority: P1)

Sebagai pengguna korporat (`@gsi.co.id`) atau administrator sistem, ketika akun saya dibuat, diperbarui (profil, avatar, status `isActive`), atau kata sandinya diubah di salah satu aplikasi (**RAHMA**, **PRESTON**, atau **DERBY**), perubahan tersebut otomatis tersinkronisasi ke dua aplikasi lainnya sehingga saya dapat masuk ke aplikasi mana pun dengan email dan kata sandi yang sama, dan sesi lama saya langsung gugur jika kata sandi diubah atau akun dinonaktifkan.

**Why this priority**: Menghilangkan friksi multi-akun dan celah keamanan akibat akun yang sudah dinonaktifkan di satu aplikasi masih aktif di aplikasi lain.

**Independent Test**: Membuat atau mengubah kata sandi pengguna di PRESTON (`bcryptjs`), memverifikasi pengiriman event `user.identity.synced` bertanda tangan `HMAC-SHA256` ke RAHMA (`scryptSync`) dan DERBY (`bcryptjs`), login langsung di ketiga aplikasi menggunakan kata sandi baru, lalu memverifikasi sesi lama tertolak setelah `pwdSig`/`isActive` berubah.

**Acceptance Scenarios**:
1. **Given** pengguna memiliki hash kata sandi berformat `scrypt:` (dari RAHMA) atau `$2a$`/`$2b$` (dari PRESTON/DERBY), **When** pengguna melakukan login di aplikasi mana pun dari ketiganya, **Then** modul autentikasi mendeteksi prefix format hash dan memverifikasi kata sandi secara akurat tanpa error.
2. **Given** akun baru dibuat, profil/avatar diperbarui, status `isActive` diubah menjadi `false`, atau kata sandi diganti di salah satu aplikasi dengan `ROLLOUT_PHASE >= 4`, **When** transaksi selesai, **Then** aplikasi asal mengirim payload `user.identity.synced` ke `/api/v1/bridge/identity-sync` pada dua aplikasi lainnya dengan header `X-GSI-Source`, `X-GSI-Timestamp`, `X-GSI-Event-Id`, dan `X-GSI-Signature` (`HMAC-SHA256`).
3. **Given** aplikasi penerima menerima event `user.identity.synced` yang valid, **When** payload diproses, **Then** aplikasi melakukan `UPSERT` berdasarkan `email` korporat secara idempoten (mencatat `X-GSI-Event-Id` di `processed_bridge_events`) dan langsung mencabut sesi aktif lama (`pwdSig` / `jti` revocation) jika kata sandi atau `isActive` berubah.
4. **Given** `X-GSI-Event-Id` yang sama dikirim ulang, **When** `/api/v1/bridge/identity-sync` menerima request duplikat, **Then** server mengembalikan `200 OK` dengan `idempotent: true` tanpa memodifikasi ulang database.

---

### User Story 2 - Pemetaan RBAC Terpadu Lintas Aplikasi (Priority: P1)

Sebagai pengelola sistem dan pemangku kepentingan PT GSI, saya ingin satu peran kanonik (`canonical_role`) dan divisi (`division_code`) pada pengguna diterjemahkan otomatis ke peran lokal yang setara di **RAHMA**, **PRESTON**, dan **DERBY**, sehingga hak akses tetap konsisten saat pengguna berpindah aplikasi.

**Why this priority**: Setiap aplikasi memiliki skema nama peran lokal yang berbeda (`CPMD_ADMIN` vs `ADMIN` vs `SUPER_ADMIN`); tanpa pemetaan kanonik, pengguna berisiko mendapat hak akses berlebih atau tertolak saat SSO.

**Independent Test**: Menguji fungsi pemetaan kanonik untuk seluruh 6 `canonical_role` dan memverifikasi `guard.ts` (PRESTON & DERBY) serta middleware sesi `auth.js` (RAHMA) menerapkan perubahan peran dalam jendela sinkronisasi.

**Acceptance Scenarios**:
1. **Given** pengguna memiliki `canonical_role` dan `division_code`, **When** akun disinkronkan atau sesi SSO dikonsumsi, **Then** peran lokal ditetapkan secara deterministik sesuai **Canonical GSI Role Matrix** (Bagian 4.2).
2. **Given** `canonical_role` adalah `INTERN`, **When** pengguna mengakses RAHMA, **Then** akses dibatasi hanya pada tampilan *Read-Only* dashboard publik internal (diblokir dari mutasi dan data sensitif divisi lain).
3. **Given** peran atau `isActive` pengguna berubah di database melalui sinkronisasi identitas, **When** pengguna melakukan request API berikutnya di PRESTON/DERBY (`guard.ts`) atau RAHMA (`auth.js`), **Then** middleware membaca status & peran terbaru dan menolak akses (`401`/`403`) bila tidak lagi berhak.

---

### User Story 3 - Seamless SSO Handoff & Global Logout (Priority: P1)

Sebagai pengguna yang sudah login di salah satu aplikasi GSI Fleet, saya dapat berpindah ke dua aplikasi lainnya dalam satu klik tanpa layar login ulang, serta dapat melakukan **Global Logout** untuk keluar serentak dari seluruh aplikasi yang sedang memiliki sesi aktif.

**Why this priority**: Memberikan pengalaman armada terpadu yang cepat sekaligus menjamin penghentian sesi menyeluruh saat pengguna selesai bekerja.

**Independent Test**: Memanggil `POST /api/auth/sso-handoff` dari aplikasi sumber, menukar token di `GET /api/auth/sso-consume` pada aplikasi tujuan dalam $\le 60$ detik, menguji penolakan token kedaluwarsa (> 60 detik) dan penggunaan ulang `jti` (replay), serta menguji `POST /api/auth/logout?global=1`.

**Acceptance Scenarios**:
1. **Given** pengguna terautentikasi memanggil `POST /api/auth/sso-handoff` dengan `target_app` (`RAHMA` | `PRESTON` | `DERBY`), **When** `ROLLOUT_PHASE >= 4`, **Then** server menerbitkan token SSO bertanda tangan `HMAC-SHA256` berumur **60 detik** yang memuat `jti` (UUID nonce), `email`, `canonical_role`, `division_code`, dan `target_app`.
2. **Given** browser mengarahkan ke `GET /api/auth/sso-consume?token=...` di aplikasi tujuan dalam masa berlaku 60 detik, **When** tanda tangan valid dan `jti` belum pernah dipakai, **Then** aplikasi tujuan mencatat `jti` ke daftar nonce terpakai, menyinkronkan profil/RBAC lokal jika perlu, menyetel cookie sesi `HttpOnly` + `Secure` asli milik aplikasi tujuan, dan mengarahkan langsung ke workspace utama peran tersebut.
3. **Given** token SSO sudah melewati 60 detik, `target_app` tidak cocok, atau `jti` sudah pernah dikonsumsi, **When** `GET /api/auth/sso-consume` dipanggil, **Then** server menolak dengan `HTTP 401 Unauthorized` dan tidak menerbitkan cookie sesi.
4. **Given** pengguna memicu `POST /api/auth/logout?global=1`, **When** diproses, **Then** aplikasi aktif mencabut sesi lokal (`jti` masuk daftar blokir) dan mengirim sinyal pencabutan sesi bertanda tangan `HMAC-SHA256` ke dua aplikasi lainnya.

---

### User Story 4 - GSI Fleet App Switcher UI/UX (Priority: P2)

Sebagai pengguna di **RAHMA**, **PRESTON**, atau **DERBY** saat `ROLLOUT_PHASE >= 4`, saya melihat tombol **GSI Fleet App Switcher** (ikon grid 9-titik) di topbar/header dan pintasan di Command Palette (`Ctrl+K` / `⌘K` pada PRESTON & DERBY) yang membuka popover interaktif berisi status kesehatan langsung ketiga aplikasi dan peran saya di masing-masing aplikasi.

**Why this priority**: Menyatukan navigasi lintas-produk secara visual sesuai Design System RAHMA tanpa membebani layout cetak maupun mode rollout lama.

**Independent Test**: Memverifikasi tombol bento 9-titik muncul saat `ROLLOUT_PHASE=4`, membuka/menutup popover via klik maupun `Alt+G`, memeriksa tampilan kartu 3 aplikasi beserta badge peran dan titik status `/api/health`, memverifikasi mode Light & Night-Comfort Dark Mode, dan memastikan elemen switcher hilang pada `@media print`.

**Acceptance Scenarios**:
1. **Given** `ROLLOUT_PHASE >= 4`, **When** pengguna membuka workspace di RAHMA, PRESTON, atau DERBY, **Then** tombol bento 9-titik tampil di topbar/header; menekan `Alt+G` membuka/menutup popover switcher.
2. **Given** popover switcher terbuka, **When** pengguna melihat daftar aplikasi, **Then** tampil 3 kartu berurutan (**RAHMA** `#0084D1`, **PRESTON** `#0A7B83`, **DERBY** `#D97706`) lengkap dengan lencana peran lokal pengguna di tiap aplikasi, lencana **"Aktif"** pada aplikasi saat ini, dan titik status kesehatan real-time dari `/api/health`.
3. **Given** pengguna berada di PRESTON atau DERBY dan menekan `Ctrl+K` / `⌘K`, **When** Command Palette terbuka, **Then** tersedia aksi cepat untuk berpindah ke aplikasi Fleet lainnya via SSO Handoff.
4. **Given** pengguna mencetak halaman (`Ctrl+P` / Mode Polosan / A4 Landscape), **When** `@media print` aktif, **Then** tombol dan popover GSI Fleet App Switcher disembunyikan sepenuhnya (`display: none`).

---

### Edge Cases

- **Feature Flag Nonaktif (`ROLLOUT_PHASE < 4`)**: Seluruh endpoint Phase 4 (`/api/v1/bridge/identity-sync`, `/api/auth/sso-handoff` mode Phase 4, `/api/auth/sso-consume` mode Phase 4, dan sinyal global logout) MUST mengembalikan `HTTP 403 Forbidden`, dan UI App Switcher tidak dirender.
- **Replay & Clock Skew**: Token SSO dengan `jti` yang sudah terpakai atau `X-GSI-Timestamp` di luar jendela 5 menit (300 detik) ditolak dengan `HTTP 401`.
- **Aplikasi Tujuan Sedang Down saat Health Check**: Jika salah satu layanan gagal dijangkau oleh probe `/api/health`, indikator titik status menampilkan warna amber/offline tanpa memblokir render popover atau aplikasi aktif.
- **Kegagalan Sinkronisasi Parsial**: Jika salah satu aplikasi penerima sedang tidak aktif saat `user.identity.synced` dikirim, event tetap tercatat di `outbox_events` untuk di-retry oleh worker outbox tanpa menggagalkan transaksi lokal.

---

## 3. Requirements *(mandatory)*

### Functional Requirements

- **FR-001 (Feature Flag Phase 4)**: Ketiga aplikasi MUST membaca variabel lingkungan masing-masing (`RAHMA_ROLLOUT_PHASE`, `PRESTON_ROLLOUT_PHASE`, `DERBY_ROLLOUT_PHASE`). Fitur Phase 4 hanya aktif apabila nilai fase $\ge 4$; jika $< 4$, endpoint Phase 4 mengembalikan `HTTP 403` dan UI switcher tidak dirender.
- **FR-002 (Dual-Hash Password Verification)**: Modul autentikasi di RAHMA (`src/lib/auth.js`), PRESTON (`src/server/auth/jwt.ts` / helper password), dan DERBY (`src/lib/security.ts`) MUST mendukung verifikasi hash ganda: format `scrypt:` (RAHMA) dan format bcrypt `$2a$` / `$2b$` / `$2y$` (PRESTON/DERBY) menggunakan perbandingan constant-time.
- **FR-003 (Identity Sync Bridge)**: Ketiga aplikasi MUST menyediakan endpoint `POST /api/v1/bridge/identity-sync` yang memverifikasi tanda tangan `HMAC-SHA256` (`GSI_BRIDGE_SECRET`), timestamp $\le 300$ detik, dan idempotensi `X-GSI-Event-Id` pada `processed_bridge_events`, lalu menjalankan `UPSERT` pengguna berdasarkan `email` (lowercase).
- **FR-004 (Event Trigger & Session Revocation)**: Pembuatan akun, pembaruan profil/avatar, perubahan status `isActive`, atau penggantian kata sandi di salah satu aplikasi MUST memicu pengiriman `user.identity.synced` ke dua aplikasi lainnya (`RAHMA_BASE_URL`, `PRESTON_BASE_URL`, `DERBY_BASE_URL`). Jika kata sandi atau `isActive` berubah, seluruh sesi aktif lama pengguna tersebut MUST langsung dicabut (`pwdSig` / `jti` revocation).
- **FR-005 (Canonical Role & Division Schema)**: Skema pengguna di ketiga aplikasi MUST menyimpan atribut `canonical_role` dan `division_code` (`OPS`, `COM`, `FIN`, `HCGA`, `ITDT`, atau nullable untuk non-divisi) dan memetakannya ke peran lokal sesuai matriks pada Bagian 4.2.
- **FR-006 (RBAC Runtime Sync)**: `guard.ts` (PRESTON & DERBY) dan middleware sesi `auth.js` (RAHMA) MUST menyinkronkan perubahan `role`, `canonical_role`, `division_code`, dan `isActive` secara konsisten saat memvalidasi sesi.
- **FR-007 (Seamless SSO Handoff & Anti-Replay)**: Ketiga aplikasi MUST menyediakan `POST /api/auth/sso-handoff` (token `HMAC-SHA256`, TTL 60 detik, berisi `jti`, `email`, `canonical_role`, `division_code`, `target_app`) dan `GET /api/auth/sso-consume` (validasi signature + TTL + target + anti-replay `jti`, sinkronisasi profil/RBAC, penerbitan cookie `HttpOnly` + `Secure` asli, dan redirect ke workspace).
- **FR-008 (Global Logout)**: `POST /api/auth/logout?global=1` MUST mencabut `jti` sesi di aplikasi aktif serta mengirim sinyal pencabutan sesi bertanda tangan `HMAC-SHA256` ke dua aplikasi lainnya.
- **FR-009 (UI/UX Switcher)**: Ketiga aplikasi MUST menampilkan **GSI Fleet App Switcher** sesuai spesifikasi UI/UX pada Bagian 5 saat `ROLLOUT_PHASE >= 4`, dan menyembunyikannya pada `@media print`.

---

## 4. Arsitektur Data & Matriks RBAC Kanonik

### 4.1 Key Entities

- **Unified User Identity (`User` / `users`)**:
  - Atribut inti: `id`, `email` (unik, lowercase), `full_name` / `name`, `password_hash` (mendukung prefix `scrypt:` atau `$2a$`/`$2b$`), `pwd_sig`, `avatar_url`, `is_active`.
  - Atribut RBAC terpadu: `canonical_role` (`SYSTEM_ADMIN`, `EXECUTIVE_BOD`, `HC_OFFICER`, `DIVISION_MENTOR`, `DIV_STAFF`, `INTERN`), `division_code` (`OPS` | `COM` | `FIN` | `HCGA` | `ITDT` | `null`), serta `role` lokal masing-masing aplikasi.
- **Processed Bridge Events (`processed_bridge_events`)**:
  - `event_id` (unik/PK untuk idempotensi `X-GSI-Event-Id`), `source` (`RAHMA` | `PRESTON` | `DERBY`), `event_type` (`user.identity.synced` | `user.session.revoked`), `processed_at`.
- **SSO Consumed Nonces (`sso_consumed_nonces` / store dengan TTL)**:
  - `jti` (UUID unik sekali pakai), `email`, `source_app`, `expires_at` (minimal disimpan hingga token TTL 60 detik berakhir).

### 4.2 Canonical GSI Role Matrix

| `canonical_role` | RAHMA (`role` & scope) | PRESTON (`role`) | DERBY (`role`) |
|---|---|---|---|
| `SYSTEM_ADMIN` | `CPMD_ADMIN` | `ADMIN` | `SUPER_ADMIN` |
| `EXECUTIVE_BOD` | `EXECUTIVE` | `HR_MANAGER` *(analitik & monitoring)* | `HC_ADMIN` |
| `HC_OFFICER` | `DIV_LEADER` *(divisi `HCGA`)* | `HRD` / `HR_MANAGER` | `HC_ADMIN` |
| `DIVISION_MENTOR` | `DIV_LEADER` *(sesuai `division_code`)* | `MENTOR` | `MENTOR` |
| `DIV_STAFF` | `DIV_LEADER` *(sesuai `division_code`)* | `EMPLOYEE` | `DIV_STAFF` |
| `INTERN` | *Akses dibatasi / Read-Only dashboard publik internal* | `INTERN` | `INTERN` |

---

## 5. Rancangan UI/UX: GSI Fleet App Switcher (`/design-taste-frontend` + Design System RAHMA)

### 5.1 Prinsip Visual & Estetika
- Mengikuti **Design System RAHMA** dan standar **anti-slop**: permukaan *crisp* tanpa dekorasi berlebihan, hirarki tipografi tegas (**Figtree** untuk label/deskripsi UI dan **IBM Plex Mono** untuk kode peran, status health, serta pintasan keyboard), tepi seragam (`14px–16px`), dan dukungan penuh **Light Mode** serta **Night-Comfort Dark Mode**.
- Implementasi lintas-stack:
  - **RAHMA**: Vanilla HTML/CSS/JS di `public/index.html`, `public/styles.css`, `public/app.js`.
  - **PRESTON & DERBY**: Komponen React + Tailwind CSS v4 (`GsiFleetAppSwitcher.tsx`) + integrasi langsung pada Command Palette (`Ctrl+K` / `⌘K`).

### 5.2 Anatomi Komponen & Tata Letak

1. **Trigger Button (Topbar / Header)**:
   - Ikon grid 9-titik (*bento switcher* 3×3) berukuran `16×16px` dengan label ringkas opsional **"GSI Fleet"** dan chip pintasan `Alt+G` pada layar desktop (`>= 1024px`).
   - Tinggi tombol `36px–40px`, radius `14px`, border halus (`#CBD5E1` di Light / `#334155` di Dark), efek hover step + active press (`scale(0.98)`), serta `aria-expanded` dan `aria-haspopup="menu"`.
2. **Popover Card (`width: 340px–380px`, `border-radius: 16px`, `padding: 12px`)**:
   - **Header Popover**: Judul `GSI FLEET WORKSPACE` (`IBM Plex Mono`, 11px uppercase) + indikator `SSO 60d` + tombol pintasan **Global Logout** di footer popover.
   - **Daftar 3 Kartu Aplikasi** (susunan vertikal rapat dengan `gap: 8px`, setiap kartu `border-radius: 14px`, `padding: 12px`, border kiri/aksen identitas aplikasi):
     1. **RAHMA** — Aksen `#0084D1` (*Cerulean*) | Subtitle: *KPI Governance & Mitigasi PICA* | Lencana peran di RAHMA (mis. `CPMD_ADMIN` / `DIV_LEADER`) | Titik status `/api/health`.
     2. **PRESTON** — Aksen `#0A7B83` (*Petrol Teal*) | Subtitle: *Rekrutmen, Kontrak & Kanban* | Lencana peran di PRESTON (mis. `ADMIN` / `HRD`) | Titik status `/api/health`.
     3. **DERBY** — Aksen `#D97706` (*Signal Amber-Gold*) | Subtitle: *Knowledge & Handover Vault* | Lencana peran di DERBY (mis. `SUPER_ADMIN` / `MENTOR`) | Titik status `/api/health`.
   - **Status Aktif & Health Indicator**:
     - Aplikasi yang sedang dibuka menampilkan lencana pill **"Aktif"** dengan warna aksen aplikasi tersebut dan tidak memicu navigasi ulang saat diklik.
     - Titik status *real-time* (`8px` circle) dari probe `/api/health`: Hijau (`#16A34A`) untuk `Online`, Amber (`#D97706`) untuk `Degraded / Offline`.
3. **Interaksi Keyboard & Aksesibilitas**:
   - `Alt+G`: Membuka/menutup popover App Switcher dari halaman workspace mana pun.
   - `Escape` atau klik di luar popover: Menutup popover dan mengembalikan fokus ke tombol pemicu.
   - `ArrowUp` / `ArrowDown` + `Enter`: Navigasi antar kartu aplikasi di dalam popover.
   - `Ctrl+K` / `⌘K` (PRESTON & DERBY): Menampilkan grup **"GSI Fleet (SSO)"** di Command Palette untuk berpindah ke RAHMA/PRESTON/DERBY langsung.
4. **Aturan Cetak (`@media print`)**:
   - Tombol pemicu dan popover GSI Fleet App Switcher wajib memiliki kelas/aturan `display: none !important` di dalam `@media print` agar tidak muncul pada **Mode Polosan** maupun ekspor **A4 Landscape**.

---

## 6. Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001 (Dual-Hash Compatibility)**: 100% uji unit verifikasi kata sandi lulus untuk format `scrypt:` dan bcrypt (`$2a$`/`$2b$`) di RAHMA (`tests/engine.test.js`), PRESTON (`vitest`), dan DERBY (`vitest`).
- **SC-002 (Identity Sync & Idempotency)**: 100% event `user.identity.synced` yang valid melakukan `UPSERT` idempoten dan mencabut sesi lama (`pwdSig`/`jti`), sementara request duplikat (`X-GSI-Event-Id` sama) mengembalikan `200 OK` (`idempotent: true`) tanpa efek samping ganda.
- **SC-003 (Canonical RBAC Accuracy)**: 100% dari 6 `canonical_role` terpetakan akurat ke peran lokal di ketiga aplikasi dan ditegakkan oleh `guard.ts` / `auth.js`.
- **SC-004 (SSO Security & TTL)**: 100% token SSO valid berpindah aplikasi dalam $\le 2$ detik tanpa login ulang; 100% token kedaluwarsa ($> 60$ detik), signature tidak valid, atau nonce `jti` ulang ditolak dengan `HTTP 401`.
- **SC-005 (Phase 4 Gate & Non-Regression)**: Saat `ROLLOUT_PHASE < 4`, seluruh endpoint Phase 4 mengembalikan `HTTP 403` dan switcher tersembunyi; seluruh test suite existing Phase 1–3 pada RAHMA, PRESTON, dan DERBY tetap lulus 100%.

---

## 7. Assumptions & Dependencies

- Ketiga aplikasi berbagi `GSI_BRIDGE_SECRET` yang sama (minimal 32 karakter) serta mengonfigurasi `RAHMA_BASE_URL` (`http://localhost:3456`), `PRESTON_BASE_URL` (`http://localhost:3000`), dan `DERBY_BASE_URL` (`http://localhost:3001`) di `.env`.
- RAHMA tetap menggunakan `pg.Pool` (tanpa Prisma), sedangkan PRESTON dan DERBY menggunakan Prisma ORM + PostgreSQL.
- Untuk skenario pengujian di lingkungan lokal tanpa koneksi antar-server aktif, uji integrasi dapat memverifikasi handler route secara langsung dan/atau menggunakan mock transport HTTP untuk outbox/global logout.

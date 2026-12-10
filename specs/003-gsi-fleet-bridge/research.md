# Research & Architectural Decisions: GSI Fleet Bridge (`003-gsi-fleet-bridge`)

## 1. Skema Penandatanganan HMAC-SHA256 & Anti-Replay
- **Decision**: Menggunakan format kanonik `${timestamp}.${eventId}.${rawBody}` yang ditandatangani dengan `HMAC-SHA256` menggunakan `GSI_BRIDGE_SECRET` dan diverifikasi dengan `crypto.timingSafeEqual`, dengan batas toleransi waktu `300` detik (5 menit) pada header `X-GSI-Timestamp`.
- **Rationale**: Mencegah *timing attack* dan *replay attack*, serta independen dari urutan serialisasi ulang JSON karena menggunakan `rawBody` mentah dari HTTP request.
- **Alternatives considered**: JWT Bearer antar-layanan (ditolak karena payload webhook perlu diautentikasi langsung terhadap `rawBody` dan `X-GSI-Event-Id` untuk idempotensi).

## 2. Tabel Outbox Terpisah (`outbox_events`) vs `audit_events`
- **Decision**: Menyimpan antrean pengiriman webhook lintas aplikasi ke tabel `outbox_events` (`OutboxEvent`) dengan `targetApp`, `targetUrl`, `attempts`, dan `lastError`, sementara `audit_events` tetap menjadi log audit internal & notifikasi email.
- **Rationale**: Memisahkan beban retry HTTP eksternal ke DERBY/RAHMA dari catatan audit domain yang bersifat permanen dan berorientasi kepatuhan.
- **Alternatives considered**: Menaruh URL target dan retry counter langsung di `audit_events` (ditolak agar struktur `audit_events` MVP v1 tidak tercampur dengan detail transport HTTP).

## 3. Idempotensi Event Masuk (`ProcessedBridgeEvent`)
- **Decision**: Menyimpan `X-GSI-Event-Id` pada tabel `processed_bridge_events` dengan constraint `@unique` di dalam transaksi Prisma yang sama saat memperbarui `Intern` dan `Task`.
- **Rationale**: Menjamin *exactly-once effect* meski pengirim melakukan retry akibat timeout jaringan; request duplikat mengembalikan `200 OK` (`idempotent: true`).
- **Alternatives considered**: Cache in-memory saja (ditolak karena hilang saat container restart atau multi-instance).

## 4. SSO Handoff 60 Detik Berbasis Email Aktif
- **Decision**: Menggunakan token singkat (`base64url(claims).base64url(hmacSha256)`) berdurasi 60 detik yang diverifikasi pada `GET /api/auth/sso-consume`, lalu mencocokkan `email` terhadap tabel `users` (`isActive = true`) sebelum menerbitkan cookie JWT `preston_token`.
- **Rationale**: Tidak memerlukan shared session store (Redis) di antara RAHMA, PRESTON, dan DERBY, serta tetap menghormati status aktif & peran lokal pengguna di PRESTON.
- **Alternatives considered**: OAuth2/OIDC IdP terpusat (ditolak untuk fase ini karena menambah kompleksitas infrastruktur di luar scope *loosely-coupled bridge*).

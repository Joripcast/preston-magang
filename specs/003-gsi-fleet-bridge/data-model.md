# Data Model: GSI Fleet Bridge (`003-gsi-fleet-bridge`)

## 1. `OutboxEvent` (`outbox_events`)
Menyimpan event keluar dari PRESTON menuju DERBY atau RAHMA.

| Field | Type | Constraints / Notes |
|---|---|---|
| `id` | `UUID` | Primary Key (`@default(uuid())`) |
| `eventType` | `VarChar(100)` | `preston.contract.locked`, `preston.contract.expiring_30d`, `preston.kpi.monthly_snapshot` |
| `targetApp` | `VarChar(30)` | `"DERBY"` \| `"RAHMA"` |
| `targetUrl` | `Text` | Endpoint tujuan lengkap |
| `entityType` | `VarChar(50)` | `"CONTRACT"` \| `"KPI_SNAPSHOT"` |
| `entityId` | `VarChar(100)` | ID kontrak atau kunci periode (`HCGA:YYYY-MM`) |
| `payload` | `JsonB` | Payload terstruktur event |
| `status` | `AuditProcessStatus` | `PENDING` \| `PROCESSED` \| `FAILED` |
| `attempts` | `Int` | Jumlah percobaan pengiriman |
| `lastError` | `Text?` | Pesan error terakhir bila gagal |
| `processedAt` | `Timestamptz?` | Waktu pemrosesan terakhir |
| `createdAt` | `Timestamptz` | Default `now()` |

## 2. `ProcessedBridgeEvent` (`processed_bridge_events`)
Menjamin idempotensi event masuk dari DERBY/RAHMA.

| Field | Type | Constraints / Notes |
|---|---|---|
| `id` | `UUID` | Primary Key |
| `eventId` | `VarChar(100)` | **Unique** (`X-GSI-Event-Id`) |
| `source` | `VarChar(30)` | Nilai header `X-GSI-Source` (mis. `"DERBY"`) |
| `eventType` | `VarChar(100)` | Nama event (mis. `"derby.handover.verified"`) |
| `processedAt` | `Timestamptz` | Default `now()` |

## 3. Perubahan Model `Intern` (`interns`) & `AuditEventType`
- `Intern.exitClearanceStatus`: `VarChar(30)`, default `"PENDING"` → menjadi `"CLEARED"` saat `derby.handover.verified` diproses.
- `Intern.exitClearedAt`: `Timestamptz?`, diisi saat clearance terverifikasi.
- `AuditEventType`: penambahan nilai enum `EXIT_CLEARANCE_VERIFIED`.
- `Task`: tugas Kanban serah terima milik pemagang terkait (yang belum `DONE`/`REJECTED`) otomatis bertransisi menjadi `DONE`.

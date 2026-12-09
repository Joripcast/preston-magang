# PRESTON Design Guideline (RAHMA v1.0 + Figtree)

Dokumen ini menjadi acuan standar antarmuka **PRESTON MVP v1** bagi PT Global Service Indonesia (GSI), memadukan struktur visual **RAHMA v1.0** dengan tipografi **Figtree**.

---

## 1. Tipografi (Typography Standard)

| Peran Teks | Font Family | Weight | Ukuran & Warna (Light / Dark) |
|------------|-------------|--------|-------------------------------|
| **Title / Display** | **Figtree** (`Figtree-VariableFont_wght.ttf`) | `700` (Bold) | `24px–44px`, `#0F172A` / `#F8FAFC` |
| **Heading (H1/H2/H3)** | **Figtree** (`Figtree-VariableFont_wght.ttf`) | `700` (Bold) | `14px–20px`, `#0F172A` / `#F8FAFC` |
| **Body & Caption** | **Figtree** (`Figtree-VariableFont_wght.ttf` & Italic) | `400`–`600` | `12px–14px`, `#1E293B`–`#334155` / `#E2E8F0`–`#CBD5E1` |
| **Code / HEX / Nomor Dokumen** | **IBM Plex Mono** | `500`, `700` | `11px–12px`, `#0F172A` / `#7DD3FC` |

File font lokal dimuat melalui `next/font/local` dari `src/app/fonts/` agar berjalan offline/standalone tanpa ketergantungan CDN eksternal.

---

## 2. Palet Warna (Color Tokens)

- **Primary GSI**: `#007BC8` (Light) | `#38BDF8` (Night-Comfort Dark)
- **Secondary / Neutral**: `#334155`
- **Success**: `#16A34A` (Pill: `#DCFCE7`, Border `#86EFAC`, Teks `#065F46`)
- **Warning**: `#F68400` (Pill: `#FEF3C7`, Border `#FDE68A`, Teks `#92400E`)
- **Danger**: `#DC2626` (Pill: `#FEE2E2`, Border `#FECACA`, Teks `#991B1B`)
- **Dark Surface**: `#0B1120` (Canvas), `#0F172A` (Card/Sidebar), `#1E293B` (Elevated)
- **Toast Black**: `#0A0A0A` (Teks `#FFFFFF`, Border `#334155`)

---

## 3. Geometri, Tata Letak & Aksesibilitas

- **Squircle Radius**: `15px` (`rounded-[15px]`) untuk kartu, tombol (`h-11 px-5`), input (`h-11`), modal, dan banner.
- **Badge Radius**: `8px` (`rounded-[8px]`) untuk kode dokumen (`C1`, `SO1`, `PKWT`) dan nomor seksi.
- **Left Brand Accent**: Bar vertikal `10px` di sisi kiri banner dan kartu dokumen.
- **Viewport Stability**: Sidebar terkunci penuh setinggi viewport (`lg:h-[100dvh] lg:sticky`) sementara konten utama dapat di-*scroll* independen.
- **Ink-Saving Print**: Mode cetak `@media print` dan `data-print-mode="bw-eco"` ("polosan").

import React from "react";
import fs from "node:fs";
import path from "node:path";
import {
  Document,
  Font,
  Image as PdfImage,
  Page,
  StyleSheet,
  Text,
  View,
  renderToBuffer,
} from "@react-pdf/renderer";

const figtreeRegular = path.resolve("scripts/fonts/Figtree-Regular.ttf");
const figtreeSemiBold = path.resolve("scripts/fonts/Figtree-SemiBold.ttf");
const figtreeBold = path.resolve("scripts/fonts/Figtree-Bold.ttf");
const figtreeItalic = path.resolve(
  "src/app/fonts/Figtree-Italic-VariableFont_wght.ttf"
);
const logoBuffer = fs.readFileSync(
  path.resolve("public/images/preston-logo.png")
);

Font.register({
  family: "Figtree",
  fonts: [
    { src: figtreeRegular, fontWeight: 400 },
    { src: figtreeSemiBold, fontWeight: 600 },
    { src: figtreeBold, fontWeight: 700 },
    { src: figtreeItalic, fontStyle: "italic", fontWeight: 400 },
  ],
});

const TEAL = "#088491";
const TEAL_LIGHT = "#ECFEFF";
const TEAL_BORDER = "#A5F3FC";
const DARK = "#0F172A";
const BODY = "#1E293B";
const MUTED = "#475569";
const BORDER = "#CBD5E1";

const styles = StyleSheet.create({
  page: {
    paddingTop: 38,
    paddingBottom: 56,
    paddingHorizontal: 40,
    fontFamily: "Figtree",
    fontSize: 10,
    color: BODY,
    lineHeight: 1.62,
    backgroundColor: "#FFFFFF",
  },
  coverHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingBottom: 14,
    marginBottom: 18,
    borderBottomWidth: 2,
    borderBottomColor: TEAL,
  },
  logoImg: {
    width: 120,
    height: 30,
    objectFit: "contain",
  },
  versionPillWrap: {
    backgroundColor: TEAL_LIGHT,
    borderWidth: 1,
    borderColor: TEAL_BORDER,
    borderRadius: 12,
    paddingTop: 4.5,
    paddingBottom: 4.5,
    paddingHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  versionPillText: {
    fontSize: 8,
    fontWeight: 700,
    color: TEAL,
    lineHeight: 1,
    textAlign: "center",
  },
  docTitleBlock: {
    borderLeftWidth: 5,
    borderLeftColor: TEAL,
    paddingLeft: 14,
    marginBottom: 18,
  },
  docEyebrow: {
    fontSize: 8.5,
    fontWeight: 700,
    color: TEAL,
    letterSpacing: 0.6,
    marginBottom: 2,
  },
  docTitle: {
    fontSize: 20,
    fontWeight: 700,
    color: DARK,
    lineHeight: 1.25,
  },
  docSubtitle: {
    fontSize: 10,
    fontWeight: 400,
    color: MUTED,
    marginTop: 4,
    lineHeight: 1.45,
  },
  tocCard: {
    marginBottom: 16,
    padding: 15,
    borderWidth: 1,
    borderColor: TEAL_BORDER,
    borderRadius: 12,
    backgroundColor: TEAL_LIGHT,
  },
  tocHeader: {
    fontSize: 11.5,
    fontWeight: 700,
    color: DARK,
    marginBottom: 8,
    paddingBottom: 5,
    borderBottomWidth: 1,
    borderBottomColor: TEAL_BORDER,
  },
  tocRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 3.5,
    borderBottomWidth: 0.5,
    borderBottomColor: "#CCFBF1",
  },
  tocLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  tocNum: {
    width: 18,
    fontSize: 9,
    fontWeight: 700,
    color: TEAL,
  },
  tocTitle: {
    fontSize: 9.5,
    fontWeight: 600,
    color: DARK,
  },
  tocPage: {
    fontSize: 8.8,
    fontWeight: 700,
    color: TEAL,
  },
  card: {
    marginBottom: 15,
    padding: 15,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    backgroundColor: "#F8FAFC",
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  cardNumPillWrap: {
    backgroundColor: TEAL,
    borderRadius: 8,
    minWidth: 26,
    paddingTop: 2.5,
    paddingBottom: 4.5,
    paddingHorizontal: 8,
    marginRight: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  cardNumPillText: {
    color: "#FFFFFF",
    fontSize: 8.5,
    fontWeight: 700,
    lineHeight: 1,
    textAlign: "center",
  },
  cardTitle: {
    fontSize: 12.5,
    fontWeight: 700,
    color: DARK,
  },
  leadText: {
    fontSize: 9.8,
    color: BODY,
    marginBottom: 9,
    lineHeight: 1.58,
  },
  stepBox: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 8,
    padding: 10,
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  stepBadgeWrap: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: TEAL,
    alignItems: "center",
    justifyContent: "center",
    paddingBottom: 1.5,
    marginTop: 1,
  },
  stepBadgeText: {
    color: "#FFFFFF",
    fontSize: 9.5,
    fontWeight: 700,
    lineHeight: 1,
    textAlign: "center",
  },
  stepContent: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 10,
    fontWeight: 700,
    color: DARK,
    marginBottom: 2,
  },
  stepDesc: {
    fontSize: 9.3,
    color: BODY,
    lineHeight: 1.55,
  },
  bulletRow: {
    flexDirection: "row",
    marginBottom: 6.5,
    paddingLeft: 2,
  },
  bulletDot: {
    width: 13,
    fontSize: 10,
    fontWeight: 700,
    color: TEAL,
  },
  bulletBody: {
    flex: 1,
    fontSize: 9.6,
    color: BODY,
    lineHeight: 1.58,
  },
  bold: {
    fontWeight: 700,
    color: DARK,
  },
  table: {
    marginTop: 6,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 8,
    overflow: "hidden",
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
    paddingVertical: 7,
    paddingHorizontal: 9,
    backgroundColor: "#FFFFFF",
  },
  tableAltRow: {
    backgroundColor: "#F8FAFC",
  },
  tableHeader: {
    backgroundColor: TEAL,
    color: "#FFFFFF",
    fontWeight: 700,
    fontSize: 9,
  },
  colRole: { width: "18%", fontWeight: 700, color: TEAL, fontSize: 8.8 },
  colPage: { width: "19%", fontWeight: 600, fontSize: 8.8, color: DARK },
  colAccess: { width: "63%", fontSize: 8.8, color: BODY, lineHeight: 1.45 },
  colRoleWhite: { width: "18%", fontWeight: 700, color: "#FFFFFF" },
  colPageWhite: { width: "19%", fontWeight: 700, color: "#FFFFFF" },
  colAccessWhite: { width: "63%", fontWeight: 700, color: "#FFFFFF" },
  colAccountName: { width: "26%", fontWeight: 700, fontSize: 8.8, color: DARK },
  colAccountEmail: { width: "36%", fontWeight: 600, fontSize: 8.8, color: TEAL },
  colAccountRole: { width: "16%", fontWeight: 700, fontSize: 8.8, color: DARK },
  colAccountPass: { width: "22%", fontSize: 8.8, color: BODY },
  colAccountNameWhite: { width: "26%", fontWeight: 700, color: "#FFFFFF" },
  colAccountEmailWhite: { width: "36%", fontWeight: 700, color: "#FFFFFF" },
  colAccountRoleWhite: { width: "16%", fontWeight: 700, color: "#FFFFFF" },
  colAccountPassWhite: { width: "22%", fontWeight: 700, color: "#FFFFFF" },
  pageHeaderMini: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingBottom: 8,
    marginBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  pageHeaderMiniText: {
    fontSize: 8.5,
    fontWeight: 600,
    color: MUTED,
  },
  footer: {
    position: "absolute",
    bottom: 22,
    left: 40,
    right: 40,
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
    paddingTop: 7,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 8,
    color: MUTED,
  },
});

function SectionHeader({ num, title }: { num: string; title: string }) {
  return (
    <View style={styles.cardHeader}>
      <View style={styles.cardNumPillWrap}>
        <Text style={styles.cardNumPillText}>{num}</Text>
      </View>
      <Text style={styles.cardTitle}>{title}</Text>
    </View>
  );
}

function Bullet({
  lead,
  children,
}: {
  lead: string;
  children: string;
}) {
  return (
    <View style={styles.bulletRow}>
      <Text style={styles.bulletDot}>•</Text>
      <Text style={styles.bulletBody}>
        <Text style={styles.bold}>{lead}: </Text>
        {children}
      </Text>
    </View>
  );
}

const TOC_ITEMS = [
  { num: "01", title: "Navigasi Awal, Beranda & Autentikasi", page: "Hal. 1" },
  { num: "02", title: "Alur Rekrutmen hingga Kontrak Terkunci", page: "Hal. 2" },
  { num: "03", title: "Pengaturan Akun, Foto Profil & Tampilan", page: "Hal. 3" },
  { num: "04", title: "Papan Kanban, Validasi Ad-Hoc & Mode Polosan", page: "Hal. 4" },
  { num: "05", title: "Analitik HC, Arsip Pengetahuan & Operasional Produksi", page: "Hal. 4" },
  { num: "06", title: "Matriks Hak Akses Pengguna (RBAC 6 Peran)", page: "Hal. 5" },
  { num: "07", title: "Daftar Akun Pengujian Lokal (Development Seed)", page: "Hal. 5" },
];

const ManualDocument = () => (
  <Document
    title="PRESTON — Panduan Pengguna & Operasional Sistem"
    author="PT Global Service Indonesia"
  >
    {/* HALAMAN 1 */}
    <Page size="A4" style={styles.page}>
      <View style={styles.coverHeader}>
        <PdfImage
          src={{ data: logoBuffer, format: "png" }}
          style={styles.logoImg}
        />
        <View style={styles.versionPillWrap}>
          <Text style={styles.versionPillText}>
            USER MANUAL v1.1 · PT GLOBAL SERVICE INDONESIA
          </Text>
        </View>
      </View>

      <View style={styles.docTitleBlock}>
        <Text style={styles.docEyebrow}>DOKUMENTASI RESMI PENGGUNA</Text>
        <Text style={styles.docTitle}>
          Panduan Pengguna &amp; Operasional PRESTON
        </Text>
        <Text style={styles.docSubtitle}>
          Pusat Rekrutmen, Penerbitan Kontrak Anti-Manipulasi, Papan Tugas Kanban &amp; Repositori Pengetahuan
        </Text>
      </View>

      {/* DAFTAR ISI */}
      <View style={styles.tocCard}>
        <Text style={styles.tocHeader}>Daftar Isi</Text>
        {TOC_ITEMS.map((item) => (
          <View key={item.num} style={styles.tocRow}>
            <View style={styles.tocLeft}>
              <Text style={styles.tocNum}>{item.num}</Text>
              <Text style={styles.tocTitle}>{item.title}</Text>
            </View>
            <Text style={styles.tocPage}>{item.page}</Text>
          </View>
        ))}
      </View>

      <View style={styles.card}>
        <SectionHeader
          num="01"
          title="Navigasi Awal, Beranda &amp; Autentikasi"
        />
        <Bullet lead="Halaman Utama (/)">
          Menampilkan pratinjau interaktif antarmuka workspace, simulasi alur kontrak hingga terkunci, simulasi Kanban (peran Mentor vs Pemagang), serta matriks hak akses.
        </Bullet>
        <Bullet lead="Pintasan Beranda">
          Klik logo PRESTON atau tombol pill Beranda di kanan atas sidebar (dan tautan Kembali ke Beranda di halaman Login/Daftar) untuk kembali ke halaman utama kapan saja.
        </Bullet>
        <Bullet lead="Masuk (/login) &amp; STAFFORD SSO (Phase 4)">
          Gunakan email &amp; kata sandi korporat (mendukung verifikasi hash ganda scryptSync dan bcryptjs) atau klik tombol Masuk dengan STAFFORD (GSI Single Sign-On) untuk login terpusat via localhost:3002 menuju /api/auth/sso-callback.
        </Bullet>
        <Bullet lead="Pendaftaran Akun Baru (Signup &amp; Sinkronisasi)">
          Akun baru dapat dibuat melalui /register (terkunci ke peran INTERN), otomatis saat kandidat diputuskan DITERIMA pada /candidates, atau disinkronkan otomatis dari STAFFORD Role Directory (:3002/directory) melalui /api/v1/bridge/identity-sync.
        </Bullet>
        <Bullet lead="GSI Fleet App Switcher &amp; Global Logout">
          Tekan Alt+Shift+G (atau Ctrl+K) untuk berpindah ke RAHMA (:3456), DERBY (:3001), atau STAFFORD (:3002) tanpa login ulang, serta gunakan Keluar Global untuk mencabut sesi serentak.
        </Bullet>
      </View>

      <View style={styles.footer} fixed>
        <Text>PRESTON User Manual · PT Global Service Indonesia</Text>
        <Text
          render={({ pageNumber, totalPages }) =>
            `Halaman ${pageNumber} dari ${totalPages}`
          }
        />
      </View>
    </Page>

    {/* HALAMAN 2 */}
    <Page size="A4" style={styles.page}>
      <View style={styles.pageHeaderMini}>
        <Text style={styles.pageHeaderMiniText}>
          PRESTON — Panduan Pengguna &amp; Operasional
        </Text>
        <Text style={styles.pageHeaderMiniText}>Bagian 02</Text>
      </View>

      <View style={styles.card}>
        <SectionHeader
          num="02"
          title="Alur Rekrutmen hingga Kontrak Terkunci"
        />
        <Text style={styles.leadText}>
          Data kandidat hanya perlu diinput satu kali. Sistem meneruskan data secara otomatis ke tahap berikutnya dan memblokir kandidat yang tidak lolos.
        </Text>

        <View style={styles.stepBox}>
          <View style={styles.stepBadgeWrap}>
            <Text style={styles.stepBadgeText}>1</Text>
          </View>
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>
              Input Kandidat &amp; Keputusan Interview (/candidates)
            </Text>
            <Text style={styles.stepDesc}>
              HRD mengisi biodata, divisi, periode, kompensasi, mentor, dan jalur program. Jika diputuskan Diterima, akun portal pemagang otomatis aktif.
            </Text>
          </View>
        </View>

        <View style={styles.stepBox}>
          <View style={styles.stepBadgeWrap}>
            <Text style={styles.stepBadgeText}>2</Text>
          </View>
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>
              Offering Letter &amp; Persetujuan Manajer (/offering-letters)
            </Text>
            <Text style={styles.stepDesc}>
              HRD menerbitkan draf penawaran dari kandidat yang lulus, lalu mengajukan ke HR_MANAGER untuk disetujui atau diminta revisi (wajib mengisi catatan revisi).
            </Text>
          </View>
        </View>

        <View style={styles.stepBox}>
          <View style={styles.stepBadgeWrap}>
            <Text style={styles.stepBadgeText}>3</Text>
          </View>
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>
              Kunci Integritas (LOCKED) &amp; Tanda Tangan
            </Text>
            <Text style={styles.stepDesc}>
              Setelah disetujui, dokumen berstatus LOCKED (tidak bisa diedit lagi di level API) dan PDF resmi siap diunduh. Pemagang atau HRD mengunggah PDF bertanda tangan (%PDF-, maks. 10 MB).
            </Text>
          </View>
        </View>

        <View style={styles.stepBox}>
          <View style={styles.stepBadgeWrap}>
            <Text style={styles.stepBadgeText}>4</Text>
          </View>
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>
              Penerbitan Kontrak Magang (/contracts)
            </Text>
            <Text style={styles.stepDesc}>
              Setelah Offering Letter terverifikasi (SIGNED), draf Kontrak Magang dibuat otomatis tanpa mengetik ulang data, lalu mengikuti alur persetujuan dan penguncian yang sama.
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.footer} fixed>
        <Text>PRESTON User Manual · PT Global Service Indonesia</Text>
        <Text
          render={({ pageNumber, totalPages }) =>
            `Halaman ${pageNumber} dari ${totalPages}`
          }
        />
      </View>
    </Page>

    {/* HALAMAN 3 */}
    <Page size="A4" style={styles.page}>
      <View style={styles.pageHeaderMini}>
        <Text style={styles.pageHeaderMiniText}>
          PRESTON — Panduan Pengguna &amp; Operasional
        </Text>
        <Text style={styles.pageHeaderMiniText}>Bagian 03</Text>
      </View>

      <View style={styles.card}>
        <SectionHeader
          num="03"
          title="Pengaturan Akun, Foto Profil &amp; Tampilan"
        />
        <Bullet lead="Membuka Pengaturan">
          Klik kartu profil akun Anda di kiri atas sidebar untuk membuka modal Pengaturan Akun &amp; Ruang Kerja.
        </Bullet>
        <Bullet lead="Profil &amp; Foto Avatar">
          Klik Ubah Foto Avatar untuk mengunggah foto (otomatis dipotong persegi 256x256 dan tersimpan per akun di PostgreSQL), atau klik Reset ke Inisial. Anda juga dapat mengubah Nama Lengkap dan Jabatan/Posisi.
        </Bullet>
        <Bullet lead="Keamanan &amp; Kata Sandi">
          Perbarui alamat email atau kata sandi akun (wajib memasukkan kata sandi saat ini sebagai verifikasi).
        </Bullet>
        <Bullet lead="Tampilan (Light Mode &amp; Dark Mode)">
          Pilih tema solid Mode Terang (Light Mode) atau Mode Malam (Dark Mode) sesuai kenyamanan kerja.
        </Bullet>
        <Bullet lead="Preferensi &amp; Backup JSON">
          Atur tampilan default Kanban (Kanban/List) dan unduh salinan profil sesi dalam format .JSON.
        </Bullet>
        <Bullet lead="Navigasi &amp; Aksi Cepat (Ctrl+K / Cmd+K)">
          Tekan Ctrl+K (atau klik Cari Cepat di sidebar) untuk melompat ke halaman apa saja, mengganti tema Light/Dark, membuka Pengaturan Akun, menyalin email sesi, atau keluar menggunakan keyboard.
        </Bullet>
        <Bullet lead="Indikator Koneksi &amp; Gulir Cepat">
          Sistem menampilkan banner peringatan otomatis apabila koneksi jaringan terputus serta tombol kembali ke atas saat halaman digulir jauh.
        </Bullet>
      </View>

      <View style={styles.footer} fixed>
        <Text>PRESTON User Manual · PT Global Service Indonesia</Text>
        <Text
          render={({ pageNumber, totalPages }) =>
            `Halaman ${pageNumber} dari ${totalPages}`
          }
        />
      </View>
    </Page>

    {/* HALAMAN 4 */}
    <Page size="A4" style={styles.page}>
      <View style={styles.pageHeaderMini}>
        <Text style={styles.pageHeaderMiniText}>
          PRESTON — Panduan Pengguna &amp; Operasional
        </Text>
        <Text style={styles.pageHeaderMiniText}>Bagian 04 – 05</Text>
      </View>

      <View style={styles.card}>
        <SectionHeader
          num="04"
          title="Papan Kanban, Validasi Ad-Hoc &amp; Mode Polosan (/tasks)"
        />
        <Bullet lead="Oper Balok Tugas">
          Seret kartu tugas antar kolom (Backlog, To Do, In Progress, In Review, Done) atau gunakan tombol panah cepat pada bagian bawah kartu.
        </Bullet>
        <Bullet lead="Delegasi Ad-Hoc &amp; Gerbang Mentor">
          Staff lintas divisi (EMPLOYEE) dapat mengajukan tugas Ad-Hoc. Tugas baru masuk ke Antrean Validasi Mentor (PENDING_VALIDATION) dan terkunci sampai Mentor pemagang terkait menekan Setujui (atau Tolak dengan alasan).
        </Bullet>
        <Bullet lead="Pemilih Warna HEX Draggable">
          HRD dan Mentor dapat memilih preset warna, mengetik kode #RRGGBB, atau menyeret kursor pada spektrum 2D &amp; slider Hue. Warna teks badge otomatis disesuaikan agar memenuhi standar kontras WCAG.
        </Bullet>
        <Bullet lead="Ekspor PDF &amp; Mode Polosan">
          Klik Ekspor PDF untuk mengunduh laporan kegiatan pemagang, atau buka Mode Polosan (/print/tasks/[internId]) untuk cetak hitam-putih hemat tinta.
        </Bullet>
      </View>

      <View style={styles.card}>
        <SectionHeader
          num="05"
          title="Analitik HC, Arsip Pengetahuan &amp; Operasional Produksi"
        />
        <Bullet lead="Analitik HC (/analytics)">
          Menampilkan rasio konversi rekrutmen, rata-rata turnaround SLA, jumlah kontrak aktif, dan daftar Early Warning kontrak berakhir dalam &lt;= 30 hari. Klik nama peserta di tabel mana pun untuk melihat modal detail komprehensif.
        </Bullet>
        <Bullet lead="Repositori Knowledge Transfer (/archives)">
          Menghimpun tautan laporan akhir, riset, dan dokumentasi proyek pemagang agar mudah dicari oleh Mentor, HRD, Staff, dan Admin.
        </Bullet>
        <Bullet lead="Monitoring &amp; Integrasi Produksi">
          Tersedia endpoint GET /api/health (cek koneksi PostgreSQL &amp; storage), POST /api/v1/admin/outbox/process (dijadwalkan via deploy/outbox-cron.sh atau .ps1), serta adapter opsional SharePoint (Microsoft Graph) dan PrivyID.
        </Bullet>
        <Bullet lead="Deployment &amp; Hardening Go-Live">
          Gunakan .env.production.example (isi JWT_SECRET &amp; set NEXT_PUBLIC_ENABLE_DEMO_LOGIN=false), jalankan npx prisma migrate deploy dan npm run prod:harden-users (--deactivate / --rotate), lalu deploy via docker-compose.prod.yml dan deploy/nginx.conf (lihat docs/GO_LIVE_CHECKLIST.md).
        </Bullet>
      </View>

      <View style={styles.footer} fixed>
        <Text>PRESTON User Manual · PT Global Service Indonesia</Text>
        <Text
          render={({ pageNumber, totalPages }) =>
            `Halaman ${pageNumber} dari ${totalPages}`
          }
        />
      </View>
    </Page>

    {/* HALAMAN 5 */}
    <Page size="A4" style={styles.page}>
      <View style={styles.pageHeaderMini}>
        <Text style={styles.pageHeaderMiniText}>
          PRESTON — Panduan Pengguna &amp; Operasional
        </Text>
        <Text style={styles.pageHeaderMiniText}>Bagian 06 – 07</Text>
      </View>

      <View style={styles.card}>
        <SectionHeader
          num="06"
          title="Matriks Hak Akses Pengguna (RBAC 6 Peran)"
        />
        <View style={styles.table}>
          <View style={[styles.tableRow, styles.tableHeader]}>
            <Text style={styles.colRoleWhite}>Peran</Text>
            <Text style={styles.colPageWhite}>Halaman Utama</Text>
            <Text style={styles.colAccessWhite}>Wewenang Utama</Text>
          </View>
          {[
            [
              "HRD",
              "/candidates",
              "Input kandidat, buat draf penawaran & kontrak, verifikasi TTD, Kanban & HEX",
            ],
            [
              "HR_MANAGER",
              "/analytics",
              "Setujui/tolak penawaran & kontrak (LOCKED), Analitik HC, pantau Kanban",
            ],
            [
              "MENTOR",
              "/mentor",
              "Pantau pemagang binaan, set tautan arsip, validasi Ad-Hoc, atur warna HEX",
            ],
            [
              "INTERN",
              "/intern",
              "Unduh & unggah TTD dokumen pribadi, geser tugas tervalidasi (To Do -> In Review)",
            ],
            [
              "EMPLOYEE",
              "/tasks",
              "Ajukan tugas Ad-Hoc lintas divisi & akses Repositori Knowledge Transfer",
            ],
            [
              "ADMIN",
              "/admin",
              "Kelola user & role, konfigurasi jalur program, monitor log audit_events",
            ],
          ].map(([r, p, a], idx) => (
            <View
              key={r}
              style={
                idx % 2 === 1
                  ? [styles.tableRow, styles.tableAltRow]
                  : styles.tableRow
              }
            >
              <Text style={styles.colRole}>{r}</Text>
              <Text style={styles.colPage}>{p}</Text>
              <Text style={styles.colAccess}>{a}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.card}>
        <SectionHeader
          num="07"
          title="Daftar Akun Pengujian Lokal (Development Seed)"
        />
        <Text style={styles.leadText}>
          Seluruh akun pengujian di bawah ini menggunakan kata sandi standar development: Preston@2026! (wajib diganti atau dinonaktifkan sebelum go-live produksi).
        </Text>
        <View style={styles.table}>
          <View style={[styles.tableRow, styles.tableHeader]}>
            <Text style={styles.colAccountNameWhite}>Nama</Text>
            <Text style={styles.colAccountEmailWhite}>Email Login</Text>
            <Text style={styles.colAccountRoleWhite}>Peran</Text>
            <Text style={styles.colAccountPassWhite}>Kata Sandi</Text>
          </View>
          {[
            ["Sari Wijaya", "staff.hc@gsi.co.id", "HRD", "Preston@2026!"],
            ["Budi Santoso", "head.hc@gsi.co.id", "HR_MANAGER", "Preston@2026!"],
            [
              "Andi Pratama",
              "mentor.digital@gsi.co.id",
              "MENTOR",
              "Preston@2026!",
            ],
            [
              "Rizal Hidayat",
              "employee.ops@gsi.co.id",
              "EMPLOYEE",
              "Preston@2026!",
            ],
            [
              "Aulia Rahmawati",
              "aulia.rahmawati@itb.ac.id",
              "INTERN",
              "Preston@2026!",
            ],
            ["IT Administrator", "admin@gsi.co.id", "ADMIN", "Preston@2026!"],
          ].map(([n, e, r, pw], idx) => (
            <View
              key={e}
              style={
                idx % 2 === 1
                  ? [styles.tableRow, styles.tableAltRow]
                  : styles.tableRow
              }
            >
              <Text style={styles.colAccountName}>{n}</Text>
              <Text style={styles.colAccountEmail}>{e}</Text>
              <Text style={styles.colAccountRole}>{r}</Text>
              <Text style={styles.colAccountPass}>{pw}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.footer} fixed>
        <Text>PRESTON User Manual · PT Global Service Indonesia</Text>
        <Text
          render={({ pageNumber, totalPages }) =>
            `Halaman ${pageNumber} dari ${totalPages}`
          }
        />
      </View>
    </Page>
  </Document>
);

async function main() {
  const outPath = path.resolve("docs/PRESTON_USER_MANUAL.pdf");
  const buffer = await renderToBuffer(<ManualDocument />);
  fs.writeFileSync(outPath, buffer);
  console.log(`Generated ${outPath} (${buffer.byteLength} bytes)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

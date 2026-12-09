import React from "react";
import fs from "node:fs";
import path from "node:path";
import {
  Document,
  Page,
  StyleSheet,
  Text,
  View,
  renderToBuffer,
} from "@react-pdf/renderer";

const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontFamily: "Helvetica",
    fontSize: 10,
    color: "#1E293B",
    lineHeight: 1.5,
  },
  headerBand: {
    borderLeftWidth: 6,
    borderLeftColor: "#088491",
    paddingLeft: 14,
    marginBottom: 18,
  },
  brandTitle: {
    fontSize: 22,
    fontFamily: "Helvetica-Bold",
    color: "#088491",
  },
  brandSubtitle: {
    fontSize: 11,
    fontFamily: "Helvetica-Bold",
    color: "#0F172A",
    marginTop: 2,
  },
  metaLine: {
    fontSize: 8.5,
    color: "#475569",
    marginTop: 4,
  },
  section: {
    marginBottom: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 8,
    backgroundColor: "#F8FAFC",
  },
  sectionTitle: {
    fontSize: 12,
    fontFamily: "Helvetica-Bold",
    color: "#088491",
    marginBottom: 6,
  },
  subTitle: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    color: "#0F172A",
    marginTop: 6,
    marginBottom: 2,
  },
  bullet: {
    marginLeft: 8,
    marginBottom: 3,
  },
  table: {
    marginTop: 6,
    borderWidth: 1,
    borderColor: "#CBD5E1",
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
    paddingVertical: 5,
    paddingHorizontal: 6,
  },
  tableHeader: {
    backgroundColor: "#088491",
    color: "#FFFFFF",
    fontFamily: "Helvetica-Bold",
  },
  colRole: { width: "22%", fontFamily: "Helvetica-Bold" },
  colPage: { width: "20%" },
  colAccess: { width: "58%" },
  footer: {
    position: "absolute",
    bottom: 24,
    left: 40,
    right: 40,
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
    paddingTop: 6,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 8,
    color: "#64748B",
  },
});

const ManualDocument = () => (
  <Document title="PRESTON — Panduan Pengguna & Operasional Sistem">
    {/* Halaman 1 */}
    <Page size="A4" style={styles.page}>
      <View style={styles.headerBand}>
        <Text style={styles.brandTitle}>PRESTON</Text>
        <Text style={styles.brandSubtitle}>
          Panduan Pengguna &amp; Operasional Sistem (User Manual)
        </Text>
        <Text style={styles.metaLine}>
          PT Global Service Indonesia · Recruitment, E-Document, Kanban &amp; Archive Hub · Versi 1.1
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>1. Ringkasan Sistem &amp; Akses Awal</Text>
        <Text>
          PRESTON adalah aplikasi web terpusat untuk mengelola proses rekrutmen pemagang,
          penerbitan Offering Letter dan Kontrak Magang anti-manipulasi, papan delegasi
          tugas (Kanban), analitik Human Capital, serta repositori Knowledge Transfer.
        </Text>
        <Text style={styles.subTitle}>Akses Halaman Utama &amp; Login:</Text>
        <Text style={styles.bullet}>
          • Landing Page (/): Menampilkan pratinjau UI dashboard, simulasi alur kontrak
          dan penguncian, simulasi Kanban (Peran Mentor &amp; Pemagang), serta matriks RBAC.
        </Text>
        <Text style={styles.bullet}>
          • Halaman Login (/login): Mendukung login email/kata sandi serta panel Akun Demo
          Simulasi (di lingkungan development). Terdapat pintasan Beranda di setiap halaman.
        </Text>
        <Text style={styles.bullet}>
          • Registrasi Pemagang (/register): Pendaftaran publik untuk kandidat/pemagang
          (otomatis terkunci ke peran INTERN).
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>2. Alur Rekrutmen, Offering Letter &amp; Kontrak</Text>
        <Text style={styles.bullet}>
          • Langkah 1 — Input Kandidat &amp; Interview (/candidates): HRD menginput data kandidat
          satu kali (nama, NIK/NIM, divisi, periode, uang saku, mentor, jalur program).
          Jika diputuskan Diterima, akun portal pemagang aktif otomatis.
        </Text>
        <Text style={styles.bullet}>
          • Langkah 2 — Offering Letter (/offering-letters): HRD membuat draf penawaran
          dari kandidat yang lolos, lalu mengajukan ke Head HC (HR_MANAGER) untuk disetujui
          atau diminta revisi (wajib mengisi catatan revisi).
        </Text>
        <Text style={styles.bullet}>
          • Langkah 3 — Penguncian &amp; Tanda Tangan: Setelah disetujui, dokumen berstatus
          LOCKED (tidak dapat diedit lagi di level API) dan PDF resmi siap diunduh. Kandidat
          atau HRD mengunggah berkas PDF bertanda tangan (%PDF-, maks 10 MB).
        </Text>
        <Text style={styles.bullet}>
          • Langkah 4 — Kontrak Magang (/contracts): Setelah Offering Letter bertanda tangan
          terverifikasi (SIGNED), kontrak dibuat otomatis tanpa mengetik ulang data.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>3. Pengaturan Akun, Foto Profil &amp; Tampilan</Text>
        <Text style={styles.bullet}>
          • Klik kartu profil akun di kiri atas sidebar untuk membuka modal Pengaturan Akun
          &amp; Ruang Kerja.
        </Text>
        <Text style={styles.bullet}>
          • Profil &amp; Avatar: Unggah foto profil (otomatis dipotong 256x256), reset ke inisial,
          serta ubah Nama Lengkap dan Jabatan/Posisi.
        </Text>
        <Text style={styles.bullet}>
          • Tampilan: Tersedia pilihan Mode Terang (Light Mode) dan Mode Malam (Dark Mode).
        </Text>
      </View>

      <View style={styles.footer}>
        <Text>PRESTON User Manual · PT Global Service Indonesia</Text>
        <Text>Halaman 1 dari 2</Text>
      </View>
    </Page>

    {/* Halaman 2 */}
    <Page size="A4" style={styles.page}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>4. Papan Kanban, Warna HEX &amp; Mode Polosan (/tasks)</Text>
        <Text style={styles.bullet}>
          • Oper Balok Antar Kolom: Seret kartu tugas (drag-and-drop) atau gunakan tombol panah
          di bagian bawah kartu (Backlog, To Do, In Progress, In Review, Done).
        </Text>
        <Text style={styles.bullet}>
          • Delegasi Ad-Hoc &amp; Gerbang Mentor: Staff lintas divisi (EMPLOYEE) dapat mengajukan
          tugas Ad-Hoc. Tugas baru masuk ke Antrean Validasi Mentor (PENDING_VALIDATION) dan
          diblokir sebelum disetujui oleh Mentor pemagang terkait.
        </Text>
        <Text style={styles.bullet}>
          • Pemilih Warna HEX Draggable: HRD dan Mentor dapat memilih warna preset, mengetik
          kode #RRGGBB, atau menyeret kursor pada spektrum warna 2D dengan kalkulasi kontras
          WCAG otomatis.
        </Text>
        <Text style={styles.bullet}>
          • Ekspor PDF &amp; Mode Polosan: Unduh laporan PDF tugas pemagang atau buka halaman cetak
          hemat tinta (/print/tasks/[internId]) dengan toggle Mode Polosan monokrom.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>5. Analitik HC, Arsip Pengetahuan &amp; Operasional</Text>
        <Text style={styles.bullet}>
          • Analitik HC (/analytics): Menampilkan rasio konversi, rata-rata SLA, jumlah kontrak
          aktif, serta daftar Early Warning kontrak berakhir dalam &lt;= 30 hari. Klik nama
          peserta untuk membuka modal detail profil dan riwayat dokumen.
        </Text>
        <Text style={styles.bullet}>
          • Repositori Knowledge Transfer (/archives): Arsip proyek dan riset pemagang yang dapat
          dicari oleh Mentor, HRD, Staff, dan Admin.
        </Text>
        <Text style={styles.bullet}>
          • Endpoint Operasional: GET /api/health untuk memantau koneksi PostgreSQL &amp; storage,
          serta POST /api/v1/admin/outbox/process untuk memproses antrean notifikasi audit_events.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>6. Matriks Hak Akses Pengguna (RBAC 6 Peran)</Text>
        <View style={styles.table}>
          <View style={[styles.tableRow, styles.tableHeader]}>
            <Text style={styles.colRole}>Peran</Text>
            <Text style={styles.colPage}>Halaman Utama</Text>
            <Text style={styles.colAccess}>Wewenang Utama</Text>
          </View>
          {[
            ["HRD", "/candidates", "Input kandidat, buat draf penawaran & kontrak, verifikasi TTD, Kanban & HEX"],
            ["HR_MANAGER", "/analytics", "Setujui/tolak penawaran & kontrak (LOCKED), Analitik HC, pantau Kanban"],
            ["MENTOR", "/mentor", "Pantau pemagang binaan, set arsip, validasi tugas Ad-Hoc, atur warna HEX"],
            ["INTERN", "/intern", "Unduh & unggah TTD dokumen pribadi, geser tugas tervalidasi (To Do -> In Review)"],
            ["EMPLOYEE", "/tasks", "Ajukan tugas Ad-Hoc lintas divisi & akses Repositori Knowledge Transfer"],
            ["ADMIN", "/admin", "Kelola user & role, konfigurasi jalur program, monitor log audit_events"],
          ].map(([r, p, a]) => (
            <View key={r} style={styles.tableRow}>
              <Text style={styles.colRole}>{r}</Text>
              <Text style={styles.colPage}>{p}</Text>
              <Text style={styles.colAccess}>{a}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.footer}>
        <Text>PRESTON User Manual · PT Global Service Indonesia</Text>
        <Text>Halaman 2 dari 2</Text>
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

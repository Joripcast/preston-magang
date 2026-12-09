import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  renderToBuffer,
} from "@react-pdf/renderer";

export interface DocumentSnapshot {
  candidateName: string;
  candidateEmail: string;
  identityNumber: string;
  identityType: string;
  division: string;
  mentorName: string;
  trackCode: string;
  startDate: string;
  endDate: string;
  compensationAmount: number;
  workingHours: string;
  customNotes?: string | null;
}

const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontSize: 10,
    fontFamily: "Helvetica",
    color: "#111827",
    lineHeight: 1.5,
  },
  header: {
    borderBottomWidth: 2,
    borderBottomColor: "#0F172A",
    paddingBottom: 10,
    marginBottom: 18,
  },
  company: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#0F172A",
  },
  subCompany: {
    fontSize: 9,
    color: "#475569",
  },
  title: {
    fontSize: 13,
    fontWeight: "bold",
    marginTop: 10,
    marginBottom: 4,
    textAlign: "center",
    textTransform: "uppercase",
  },
  codeBadge: {
    fontSize: 9,
    textAlign: "center",
    color: "#334155",
    marginBottom: 16,
  },
  section: {
    marginBottom: 12,
  },
  row: {
    flexDirection: "row",
    borderBottomWidth: 0.5,
    borderBottomColor: "#E2E8F0",
    paddingVertical: 5,
  },
  label: {
    width: "38%",
    fontWeight: "bold",
    color: "#334155",
  },
  value: {
    width: "62%",
    color: "#0F172A",
  },
  footer: {
    marginTop: 32,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  sigBox: {
    width: "42%",
    borderTopWidth: 1,
    borderTopColor: "#94A3B8",
    paddingTop: 6,
    marginTop: 48,
    textAlign: "center",
    fontSize: 9,
  },
});

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export async function renderOfficialDocumentPdf(params: {
  kind: "OFFERING_LETTER" | "CONTRACT";
  code: string;
  upstreamCode: string;
  snapshot: DocumentSnapshot;
  approvedAt: Date;
}): Promise<Buffer> {
  const titleText =
    params.kind === "OFFERING_LETTER"
      ? "Surat Penawaran Pemagangan (Offering Letter)"
      : "Perjanjian Pemagangan (PKWT / Kontrak)";

  const doc = (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.company}>PT GLOBAL SERVICE INDONESIA (GSI)</Text>
          <Text style={styles.subCompany}>
            Digital Solution &amp; Human Capital — Dokumen Resmi Nirkertas PRESTON
          </Text>
        </View>

        <Text style={styles.title}>{titleText}</Text>
        <Text style={styles.codeBadge}>
          Nomor Dokumen: {params.code} | Referensi: {params.upstreamCode} | Disetujui:{" "}
          {params.approvedAt.toISOString().slice(0, 10)}
        </Text>

        <View style={styles.section}>
          <Text style={{ marginBottom: 8 }}>
            Dengan hormat, bersama dokumen ini PT Global Service Indonesia menetapkan ketentuan
            penempatan pemagangan bagi kandidat berikut:
          </Text>
          <View style={styles.row}>
            <Text style={styles.label}>Nama Lengkap</Text>
            <Text style={styles.value}>{params.snapshot.candidateName}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Identitas ({params.snapshot.identityType})</Text>
            <Text style={styles.value}>{params.snapshot.identityNumber}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Email</Text>
            <Text style={styles.value}>{params.snapshot.candidateEmail}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Jalur Program</Text>
            <Text style={styles.value}>{params.snapshot.trackCode}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Divisi Penempatan</Text>
            <Text style={styles.value}>{params.snapshot.division}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>PIC / Mentor</Text>
            <Text style={styles.value}>{params.snapshot.mentorName}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Periode Magang</Text>
            <Text style={styles.value}>
              {params.snapshot.startDate} s/d {params.snapshot.endDate}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Jam Kerja</Text>
            <Text style={styles.value}>{params.snapshot.workingHours}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Kompensasi / Uang Saku</Text>
            <Text style={styles.value}>
              {formatCurrency(params.snapshot.compensationAmount)} / bulan
            </Text>
          </View>
          {params.snapshot.customNotes ? (
            <View style={styles.row}>
              <Text style={styles.label}>Catatan Tambahan</Text>
              <Text style={styles.value}>{params.snapshot.customNotes}</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.footer}>
          <View style={styles.sigBox}>
            <Text>Pihak Pertama (PT GSI - Head HC)</Text>
          </View>
          <View style={styles.sigBox}>
            <Text>Pihak Kedua ({params.snapshot.candidateName})</Text>
          </View>
        </View>
      </Page>
    </Document>
  );

  return renderToBuffer(doc);
}

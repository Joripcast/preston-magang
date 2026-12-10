import React from "react";
import {
  Document,
  Page,
  StyleSheet,
  Text,
  View,
  renderToBuffer,
} from "@react-pdf/renderer";

export interface GraduationCertificateInput {
  contractCode: string;
  internName: string;
  internEmail: string;
  division: string;
  mentorName: string;
  startDate: string;
  endDate: string;
  checksumSha256: string;
  handoverStatus: string;
  clearedAt: string;
}

const styles = StyleSheet.create({
  page: {
    padding: 44,
    fontFamily: "Helvetica",
    backgroundColor: "#FFFFFF",
    color: "#0F172A",
  },
  frame: {
    borderWidth: 2,
    borderColor: "#0A7B83",
    borderRadius: 12,
    padding: 32,
  },
  eyebrow: {
    fontSize: 9,
    fontWeight: "bold",
    color: "#0A7B83",
    letterSpacing: 1.4,
    marginBottom: 8,
  },
  title: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#0F172A",
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 10.5,
    color: "#475569",
    marginBottom: 22,
  },
  nameBlock: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: "#ECFEFF",
    borderLeftWidth: 4,
    borderLeftColor: "#0A7B83",
    marginBottom: 20,
  },
  internName: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#0F172A",
  },
  internMeta: {
    fontSize: 10,
    color: "#334155",
    marginTop: 4,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
    paddingBottom: 6,
    borderBottomWidth: 0.5,
    borderBottomColor: "#E2E8F0",
  },
  label: {
    fontSize: 9.5,
    color: "#64748B",
  },
  val: {
    fontSize: 9.5,
    fontWeight: "bold",
    color: "#0F172A",
  },
  checksumBox: {
    marginTop: 18,
    padding: 12,
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 8,
  },
  checksumLabel: {
    fontSize: 8.5,
    fontWeight: "bold",
    color: "#0A7B83",
    marginBottom: 4,
  },
  checksumVal: {
    fontSize: 8,
    fontFamily: "Courier",
    color: "#1E293B",
  },
  footer: {
    marginTop: 22,
    fontSize: 8.5,
    color: "#64748B",
  },
});

const CertificateDocument = ({
  data,
}: {
  data: GraduationCertificateInput;
}) => (
  <Document
    title={`Sertifikat Kelulusan Magang - ${data.internName}`}
    author="PT Global Service Indonesia"
  >
    <Page size="A4" orientation="landscape" style={styles.page}>
      <View style={styles.frame}>
        <Text style={styles.eyebrow}>
          PT GLOBAL SERVICE INDONESIA · PRESTON × DERBY VERIFIED
        </Text>
        <Text style={styles.title}>
          Sertifikat Kelulusan &amp; Penyelesaian Magang
        </Text>
        <Text style={styles.subtitle}>
          Diberikan sebagai bukti penyelesaian program pemagangan dan
          serah terima aset pengetahuan yang telah terverifikasi.
        </Text>

        <View style={styles.nameBlock}>
          <Text style={styles.internName}>{data.internName}</Text>
          <Text style={styles.internMeta}>
            {data.internEmail} · Divisi {data.division}
          </Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>Kode Kontrak</Text>
          <Text style={styles.val}>{data.contractCode}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Periode Magang</Text>
          <Text style={styles.val}>
            {data.startDate} s/d {data.endDate}
          </Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Mentor Pembimbing</Text>
          <Text style={styles.val}>{data.mentorName}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Status Handover DERBY</Text>
          <Text style={styles.val}>{data.handoverStatus}</Text>
        </View>

        <View style={styles.checksumBox}>
          <Text style={styles.checksumLabel}>
            SHA-256 HANDOVER PACKET CHECKSUM (DERBY VERIFIED &amp; LOCKED)
          </Text>
          <Text style={styles.checksumVal}>{data.checksumSha256}</Text>
        </View>

        <Text style={styles.footer}>
          Diverifikasi pada {data.clearedAt} · Dokumen resmi diterbitkan oleh
          PRESTON
        </Text>
      </View>
    </Page>
  </Document>
);

export async function renderGraduationCertificatePdf(
  data: GraduationCertificateInput
): Promise<Buffer> {
  return renderToBuffer(<CertificateDocument data={data} />);
}

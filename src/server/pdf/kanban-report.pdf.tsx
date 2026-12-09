import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  renderToBuffer,
} from "@react-pdf/renderer";

const styles = StyleSheet.create({
  page: {
    padding: 36,
    fontSize: 9.5,
    fontFamily: "Helvetica",
    color: "#0F172A",
    lineHeight: 1.45,
  },
  header: {
    borderBottomWidth: 2,
    borderBottomColor: "#0F172A",
    paddingBottom: 10,
    marginBottom: 14,
  },
  company: {
    fontSize: 13,
    fontWeight: "bold",
  },
  subtitle: {
    fontSize: 8.5,
    color: "#334155",
    marginTop: 2,
  },
  title: {
    fontSize: 12,
    fontWeight: "bold",
    marginBottom: 8,
    textTransform: "uppercase",
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
    fontSize: 9,
    color: "#334155",
  },
  tableHeader: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#0F172A",
    paddingVertical: 5,
    fontWeight: "bold",
    backgroundColor: "#F1F5F9",
  },
  row: {
    flexDirection: "row",
    borderBottomWidth: 0.5,
    borderBottomColor: "#CBD5E1",
    paddingVertical: 5,
  },
  colCode: { width: "16%", paddingRight: 4 },
  colTitle: { width: "36%", paddingRight: 4 },
  colStatus: { width: "20%", paddingRight: 4 },
  colPriority: { width: "12%", paddingRight: 4 },
  colHours: { width: "16%", textAlign: "right" },
});

export async function renderKanbanActivityPdf(params: {
  internName: string;
  division: string;
  mentorName: string;
  tasks: {
    code: string;
    title: string;
    status: string;
    priority: string;
    isAdHoc: boolean;
    estimatedHours: unknown;
    actualHours: unknown;
  }[];
}): Promise<Buffer> {
  const doc = (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.company}>PT GLOBAL SERVICE INDONESIA (GSI)</Text>
          <Text style={styles.subtitle}>
            PRESTON — Laporan Aktivitas Kanban &amp; Delegasi Tugas Pemagang
          </Text>
        </View>

        <Text style={styles.title}>Rekap Aktivitas Tugas Pemagang</Text>

        <View style={styles.metaRow}>
          <Text>
            Peserta: {params.internName} ({params.division})
          </Text>
          <Text>Mentor: {params.mentorName}</Text>
        </View>

        <View style={styles.tableHeader}>
          <Text style={styles.colCode}>Kode</Text>
          <Text style={styles.colTitle}>Judul Tugas</Text>
          <Text style={styles.colStatus}>Status</Text>
          <Text style={styles.colPriority}>Prioritas</Text>
          <Text style={styles.colHours}>Est / Aktual</Text>
        </View>

        {params.tasks.map((t) => (
          <View key={t.code} style={styles.row}>
            <Text style={styles.colCode}>{t.code}</Text>
            <Text style={styles.colTitle}>
              {t.title} {t.isAdHoc ? "[AD-HOC]" : ""}
            </Text>
            <Text style={styles.colStatus}>{t.status}</Text>
            <Text style={styles.colPriority}>{t.priority}</Text>
            <Text style={styles.colHours}>
              {Number(t.estimatedHours ?? 0)}j / {Number(t.actualHours ?? 0)}j
            </Text>
          </View>
        ))}
      </Page>
    </Document>
  );

  return renderToBuffer(doc);
}

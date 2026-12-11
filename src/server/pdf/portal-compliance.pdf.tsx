import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  renderToBuffer,
} from "@react-pdf/renderer";
import {
  computeInternMetrics,
  getPortalTargetLabel,
  type PortalInternRecord,
  type PortalTrackFilter,
} from "@/lib/portal-export";

const styles = StyleSheet.create({
  page: {
    padding: 32,
    fontSize: 9,
    fontFamily: "Helvetica",
    color: "#0F172A",
    lineHeight: 1.4,
  },
  header: {
    borderBottomWidth: 2,
    borderBottomColor: "#0A7B83",
    paddingBottom: 8,
    marginBottom: 12,
  },
  company: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#0F172A",
  },
  subtitle: {
    fontSize: 8.5,
    color: "#334155",
    marginTop: 2,
  },
  noticeBox: {
    backgroundColor: "#F0FDFA",
    borderWidth: 1,
    borderColor: "#99F6E4",
    borderRadius: 4,
    padding: 8,
    marginBottom: 12,
    fontSize: 8,
    color: "#115E59",
  },
  sectionTitle: {
    fontSize: 10.5,
    fontWeight: "bold",
    marginTop: 8,
    marginBottom: 6,
    color: "#0F172A",
    textTransform: "uppercase",
  },
  tableHeader: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#0F172A",
    paddingVertical: 4,
    fontWeight: "bold",
    backgroundColor: "#F1F5F9",
    fontSize: 8,
  },
  row: {
    flexDirection: "row",
    borderBottomWidth: 0.5,
    borderBottomColor: "#CBD5E1",
    paddingVertical: 4,
    fontSize: 8,
  },
  internCard: {
    marginTop: 10,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 4,
    padding: 8,
  },
  internHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderBottomWidth: 0.5,
    borderBottomColor: "#E2E8F0",
    paddingBottom: 4,
    marginBottom: 6,
  },
  internName: {
    fontSize: 9.5,
    fontWeight: "bold",
    color: "#0F172A",
  },
  internMeta: {
    fontSize: 8,
    color: "#334155",
  },
  footer: {
    marginTop: 16,
    borderTopWidth: 0.5,
    borderTopColor: "#CBD5E1",
    paddingTop: 6,
    fontSize: 7.5,
    color: "#475569",
    flexDirection: "row",
    justifyContent: "space-between",
  },
});

export async function renderPortalCompliancePdf(params: {
  trackFilter: PortalTrackFilter;
  generatedBy: string;
  generatedAtIso: string;
  periodLabel: string;
  records: readonly PortalInternRecord[];
}): Promise<Buffer> {
  const doc = (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.company}>PT GLOBAL SERVICE INDONESIA (GSI)</Text>
          <Text style={styles.subtitle}>
            PRESTON — Rekap Terstruktur Pelaporan Portal MBKM, MagangHub Kemnaker &amp; Reguler
          </Text>
        </View>

        <View style={styles.noticeBox}>
          <Text>
            Single Source of Truth: PRESTON menyimpan seluruh kontrak, logbook aktivitas Kanban, dan
            evaluasi mentor secara terpusat untuk diunggah/disalin ke Portal Mitra MBKM
            (Kemdiktisaintek) maupun MagangHub Penyelenggara (Kemnaker).
          </Text>
        </View>

        <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 8, fontSize: 8 }}>
          <Text>Filter Jalur: {params.trackFilter}</Text>
          <Text>Periode: {params.periodLabel}</Text>
          <Text>Total Peserta: {params.records.length}</Text>
        </View>

        <Text style={styles.sectionTitle}>Ringkasan Peserta &amp; Kontrak</Text>
        <View style={styles.tableHeader}>
          <Text style={{ width: "13%" }}>Jalur</Text>
          <Text style={{ width: "24%" }}>Nama Peserta</Text>
          <Text style={{ width: "18%" }}>Divisi</Text>
          <Text style={{ width: "19%" }}>Mentor</Text>
          <Text style={{ width: "14%" }}>Kontrak</Text>
          <Text style={{ width: "12%", textAlign: "right" }}>Progres</Text>
        </View>

        {params.records.length === 0 ? (
          <View style={styles.row}>
            <Text style={{ color: "#64748B" }}>
              Tidak ada data peserta yang cocok dengan filter jalur/periode.
            </Text>
          </View>
        ) : (
          params.records.map((r) => {
            const m = computeInternMetrics(r.tasks);
            return (
              <View key={r.id} style={styles.row}>
                <Text style={{ width: "13%", fontWeight: "bold" }}>{r.trackCode}</Text>
                <Text style={{ width: "24%" }}>{r.fullName}</Text>
                <Text style={{ width: "18%" }}>{r.division}</Text>
                <Text style={{ width: "19%" }}>{r.mentorName}</Text>
                <Text style={{ width: "14%" }}>{r.contractCode ?? "-"}</Text>
                <Text style={{ width: "12%", textAlign: "right" }}>
                  {m.doneTasks}/{m.totalTasks} ({m.completionRatePct}%)
                </Text>
              </View>
            );
          })
        )}

        <Text style={styles.sectionTitle}>Rincian Logbook &amp; Evaluasi Per Peserta</Text>
        {params.records.map((r) => {
          const m = computeInternMetrics(r.tasks);
          return (
            <View key={`detail-${r.id}`} style={styles.internCard} wrap={false}>
              <View style={styles.internHeader}>
                <View>
                  <Text style={styles.internName}>
                    {r.fullName} — [{r.trackCode}]
                  </Text>
                  <Text style={styles.internMeta}>
                    Portal Tujuan: {getPortalTargetLabel(r.trackCode)}
                  </Text>
                </View>
                <View style={{ alignItems: "flex-end" }}>
                  <Text style={styles.internMeta}>
                    Periode: {r.startDate} s.d. {r.endDate}
                  </Text>
                  <Text style={styles.internMeta}>
                    Jam Aktual: {m.totalActualHours} jam • Selesai: {m.completionRatePct}%
                  </Text>
                </View>
              </View>

              {r.tasks.length === 0 ? (
                <Text style={{ fontSize: 8, color: "#64748B" }}>
                  Belum ada entri aktivitas/logbook pada periode ini.
                </Text>
              ) : (
                r.tasks.slice(0, 12).map((t) => (
                  <View key={t.code} style={{ marginBottom: 3 }}>
                    <Text style={{ fontSize: 8, fontWeight: "bold" }}>
                      • [{t.code}] {t.title} ({t.status} • {t.actualHours ?? t.estimatedHours ?? 0} jam)
                    </Text>
                    <Text style={{ fontSize: 7.5, color: "#475569", paddingLeft: 8 }}>
                      {t.progressNotes || t.description || "Tanpa catatan tambahan"}
                    </Text>
                  </View>
                ))
              )}
              {r.tasks.length > 12 ? (
                <Text style={{ fontSize: 7.5, color: "#0A7B83", marginTop: 2 }}>
                  + {r.tasks.length - 12} aktivitas lainnya (lihat ekspor .CSV untuk daftar lengkap).
                </Text>
              ) : null}
            </View>
          );
        })}

        <View style={styles.footer}>
          <Text>Diekspor oleh: {params.generatedBy}</Text>
          <Text>Waktu Cetak: {params.generatedAtIso.slice(0, 19).replace("T", " ")} UTC</Text>
        </View>
      </Page>
    </Document>
  );

  return renderToBuffer(doc);
}

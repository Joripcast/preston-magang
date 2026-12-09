import { getStorageAdapter } from "@/server/adapters/storage";
import {
  renderOfficialDocumentPdf,
  type DocumentSnapshot,
} from "@/server/pdf/document-pdf";

export class PdfGeneratorService {
  static async generateAndStore(params: {
    kind: "OFFERING_LETTER" | "CONTRACT";
    code: string;
    upstreamCode: string;
    snapshot: DocumentSnapshot;
    approvedAt: Date;
  }) {
    const buffer = await renderOfficialDocumentPdf(params);
    const storage = getStorageAdapter();
    const now = params.approvedAt;

    return storage.savePdf({
      year: now.getFullYear(),
      month: now.getMonth() + 1,
      documentCode: params.code,
      buffer,
    });
  }
}

import { DocumentWorkflowBoard } from "@/components/DocumentWorkflowBoard";

export default function ContractsPage() {
  return (
    <DocumentWorkflowBoard
      kind="CONTRACT"
      title="Kontrak Pemagangan"
      subtitle="Draf kontrak otomatis terisi dari data kandidat dan Offering Letter yang sudah ditandatangani."
    />
  );
}

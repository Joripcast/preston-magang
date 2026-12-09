import { NextResponse } from "next/server";
import { fail, handleApiError } from "@/lib/api-response";
import { requireAuth } from "@/server/auth/guard";
import { renderKanbanActivityPdf } from "@/server/pdf/kanban-report.pdf";
import { TaskService } from "@/services/task-service";

export async function GET(req: Request) {
  try {
    const user = await requireAuth(req, [
      "HRD",
      "HR_MANAGER",
      "MENTOR",
      "INTERN",
      "ADMIN",
    ]);

    const url = new URL(req.url);
    const internId = url.searchParams.get("internId");
    if (!internId) {
      return fail("VALIDATION_ERROR", "Parameter internId wajib diisi", 400);
    }

    const { intern, tasks } = await TaskService.getInternReportData(internId, {
      sub: user.sub,
      role: user.role,
      email: user.email,
    });

    const buffer = await renderKanbanActivityPdf({
      internName: intern.user.fullName,
      division: intern.candidate.division,
      mentorName: intern.mentor.fullName,
      tasks,
    });

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="kanban-${intern.id.slice(0, 8)}.pdf"`,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

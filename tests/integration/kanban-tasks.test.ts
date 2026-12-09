import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { prisma } from "@/server/db/prisma";
import { signAuthToken } from "@/server/auth/jwt";
import { GET as getTasks, POST as postTask } from "@/app/api/tasks/route";
import { DELETE as deleteTask, GET as getTaskById } from "@/app/api/tasks/[id]/route";
import { PATCH as patchTaskStatus } from "@/app/api/tasks/[id]/status/route";
import { POST as postValidateTask } from "@/app/api/tasks/[id]/validate/route";

const runDbTests = Boolean(process.env.DATABASE_URL);

describe.skipIf(!runDbTests)("Kanban Tasks RBAC, Ad-Hoc Gatekeeper & Audit Outbox", () => {
  const createdTaskIds: string[] = [];
  let employeeToken = "";
  let internToken = "";
  let assignedMentorToken = "";
  let otherMentorToken = "";
  let hrdToken = "";
  let internId = "";
  let assignedMentorId = "";

  beforeAll(async () => {
    const employee = await prisma.user.findUniqueOrThrow({
      where: { email: "employee.ops@gsi.co.id" },
    });
    const internUser = await prisma.user.findUniqueOrThrow({
      where: { email: "aulia.rahmawati@itb.ac.id" },
    });
    const assignedMentor = await prisma.user.findUniqueOrThrow({
      where: { email: "mentor.digital@gsi.co.id" },
    });
    const otherMentor = await prisma.user.findUniqueOrThrow({
      where: { email: "mentor.data@gsi.co.id" },
    });
    const hrd = await prisma.user.findUniqueOrThrow({
      where: { email: "staff.hc@gsi.co.id" },
    });

    const intern = await prisma.intern.findFirstOrThrow({
      where: { userId: internUser.id },
    });

    internId = intern.id;
    assignedMentorId = assignedMentor.id;

    employeeToken = await signAuthToken({
      sub: employee.id,
      email: employee.email,
      role: employee.role,
      fullName: employee.fullName,
    });
    internToken = await signAuthToken({
      sub: internUser.id,
      email: internUser.email,
      role: internUser.role,
      fullName: internUser.fullName,
    });
    assignedMentorToken = await signAuthToken({
      sub: assignedMentor.id,
      email: assignedMentor.email,
      role: assignedMentor.role,
      fullName: assignedMentor.fullName,
    });
    otherMentorToken = await signAuthToken({
      sub: otherMentor.id,
      email: otherMentor.email,
      role: otherMentor.role,
      fullName: otherMentor.fullName,
    });
    hrdToken = await signAuthToken({
      sub: hrd.id,
      email: hrd.email,
      role: hrd.role,
      fullName: hrd.fullName,
    });
  });

  afterAll(async () => {
    if (createdTaskIds.length > 0) {
      await prisma.auditEvent.deleteMany({
        where: {
          entityType: "TASK",
          entityId: { in: createdTaskIds },
        },
      });
      await prisma.task.deleteMany({
        where: { id: { in: createdTaskIds } },
      });
    }
    await prisma.$disconnect();
  });

  it("enforces full ad-hoc gatekeeper, RBAC, and atomic audit_events flow", async () => {
    // 1. EMPLOYEE submits an ad-hoc task request -> PENDING_VALIDATION + TASK_AD_HOC_REQUESTED
    const createReq = new NextRequest("http://localhost/api/tasks", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${employeeToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        internId,
        mentorId: assignedMentorId,
        title: "Test Ad-Hoc Integration Banner",
        description: "Permintaan ad-hoc dari unit operasional untuk QA.",
        category: "Operasional",
        priority: "HIGH",
        colorHex: "#F59E0B",
        isAdHoc: true,
        estimatedHours: 3,
      }),
    });
    const createRes = await postTask(createReq);
    expect(createRes.status).toBe(201);
    const createdJson = (await createRes.json()) as {
      ok: boolean;
      data: { id: string; status: string; isAdHoc: boolean; colorHex: string };
    };
    const taskId = createdJson.data.id;
    createdTaskIds.push(taskId);

    expect(createdJson.data.status).toBe("PENDING_VALIDATION");
    expect(createdJson.data.isAdHoc).toBe(true);
    expect(createdJson.data.colorHex).toBe("#F59E0B");

    const requestedAudit = await prisma.auditEvent.findFirst({
      where: { entityType: "TASK", entityId: taskId, eventType: "TASK_AD_HOC_REQUESTED" },
    });
    expect(requestedAudit).not.toBeNull();

    // 2. INTERN cannot move PENDING_VALIDATION task to IN_PROGRESS -> 422 AD_HOC_VALIDATION_REQUIRED
    const blockedMoveRes = await patchTaskStatus(
      new NextRequest(`http://localhost/api/tasks/${taskId}/status`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${internToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: "IN_PROGRESS" }),
      }),
      { params: Promise.resolve({ id: taskId }) }
    );
    expect(blockedMoveRes.status).toBe(422);
    const blockedBody = (await blockedMoveRes.json()) as { error?: { code?: string } };
    expect(blockedBody.error?.code).toBe("AD_HOC_VALIDATION_REQUIRED");

    // 3. Unassigned MENTOR is forbidden from validating -> 403
    const wrongMentorRes = await postValidateTask(
      new NextRequest(`http://localhost/api/tasks/${taskId}/validate`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${otherMentorToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action: "APPROVE" }),
      }),
      { params: Promise.resolve({ id: taskId }) }
    );
    expect(wrongMentorRes.status).toBe(403);

    // 4. Assigned MENTOR rejecting without rejectionNotes -> 400
    const missingNotesRes = await postValidateTask(
      new NextRequest(`http://localhost/api/tasks/${taskId}/validate`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${assignedMentorToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action: "REJECT" }),
      }),
      { params: Promise.resolve({ id: taskId }) }
    );
    expect(missingNotesRes.status).toBe(400);

    // 5. Assigned MENTOR approves -> TODO + TASK_AD_HOC_VALIDATED
    const approveRes = await postValidateTask(
      new NextRequest(`http://localhost/api/tasks/${taskId}/validate`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${assignedMentorToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action: "APPROVE" }),
      }),
      { params: Promise.resolve({ id: taskId }) }
    );
    expect(approveRes.status).toBe(200);
    const approvedJson = (await approveRes.json()) as {
      data: { status: string; validatedBy: string | null };
    };
    expect(approvedJson.data.status).toBe("TODO");
    expect(approvedJson.data.validatedBy).toBe(assignedMentorId);

    const validatedAudit = await prisma.auditEvent.findFirst({
      where: { entityType: "TASK", entityId: taskId, eventType: "TASK_AD_HOC_VALIDATED" },
    });
    expect(validatedAudit).not.toBeNull();

    // 6. INTERN moves TODO -> IN_PROGRESS -> IN_REVIEW -> 200 + TASK_STATUS_CHANGED
    const toProgressRes = await patchTaskStatus(
      new NextRequest(`http://localhost/api/tasks/${taskId}/status`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${internToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: "IN_PROGRESS" }),
      }),
      { params: Promise.resolve({ id: taskId }) }
    );
    expect(toProgressRes.status).toBe(200);

    const toReviewRes = await patchTaskStatus(
      new NextRequest(`http://localhost/api/tasks/${taskId}/status`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${internToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          status: "IN_REVIEW",
          progressNotes: "PR #99 siap direview",
          actualHours: 2.5,
        }),
      }),
      { params: Promise.resolve({ id: taskId }) }
    );
    expect(toReviewRes.status).toBe(200);

    const statusAuditCount = await prisma.auditEvent.count({
      where: { entityType: "TASK", entityId: taskId, eventType: "TASK_STATUS_CHANGED" },
    });
    expect(statusAuditCount).toBe(2);

    // 7. INTERN cannot move to DONE or delete task -> 403
    const internDoneRes = await patchTaskStatus(
      new NextRequest(`http://localhost/api/tasks/${taskId}/status`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${internToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: "DONE" }),
      }),
      { params: Promise.resolve({ id: taskId }) }
    );
    expect(internDoneRes.status).toBe(403);

    const internDeleteRes = await deleteTask(
      new NextRequest(`http://localhost/api/tasks/${taskId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${internToken}` },
      }),
      { params: Promise.resolve({ id: taskId }) }
    );
    expect(internDeleteRes.status).toBe(403);

    // 8. Detail endpoint returns auditEvents timeline
    const detailRes = await getTaskById(
      new NextRequest(`http://localhost/api/tasks/${taskId}`, {
        headers: { Authorization: `Bearer ${hrdToken}` },
      }),
      { params: Promise.resolve({ id: taskId }) }
    );
    expect(detailRes.status).toBe(200);
    const detailJson = (await detailRes.json()) as {
      data: { auditTimeline: unknown[] };
    };
    expect(detailJson.data.auditTimeline.length).toBeGreaterThanOrEqual(4);
  });

  it("allows assigned mentor to reject ad-hoc task with notes and logs TASK_AD_HOC_REJECTED", async () => {
    const createRes = await postTask(
      new NextRequest("http://localhost/api/tasks", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${employeeToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          internId,
          title: "Test Ad-Hoc To Reject",
          category: "Umum",
          priority: "LOW",
          colorHex: "#64748B",
        }),
      })
    );
    expect(createRes.status).toBe(201);
    const { data: task } = (await createRes.json()) as { data: { id: string } };
    createdTaskIds.push(task.id);

    const rejectRes = await postValidateTask(
      new NextRequest(`http://localhost/api/tasks/${task.id}/validate`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${assignedMentorToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "REJECT",
          rejectionNotes: "Intern sedang fokus deliverable sprint utama.",
        }),
      }),
      { params: Promise.resolve({ id: task.id }) }
    );
    expect(rejectRes.status).toBe(200);
    const rejectedJson = (await rejectRes.json()) as {
      data: { status: string; rejectionNotes: string };
    };
    expect(rejectedJson.data.status).toBe("REJECTED");
    expect(rejectedJson.data.rejectionNotes).toContain("sprint utama");

    const rejectedAudit = await prisma.auditEvent.findFirst({
      where: { entityType: "TASK", entityId: task.id, eventType: "TASK_AD_HOC_REJECTED" },
    });
    expect(rejectedAudit).not.toBeNull();

    // EMPLOYEE can list their own submitted tasks
    const listRes = await getTasks(
      new NextRequest("http://localhost/api/tasks", {
        headers: { Authorization: `Bearer ${employeeToken}` },
      })
    );
    expect(listRes.status).toBe(200);
  });
});

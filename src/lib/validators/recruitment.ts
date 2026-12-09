import { z } from "zod";

export const candidateInputSchema = z
  .object({
    fullName: z.string().min(2, "Nama lengkap minimal 2 karakter").max(255),
    email: z.string().email("Format email tidak valid").max(255),
    identityNumber: z.string().min(5, "NIK/NIM minimal 5 karakter").max(50),
    identityType: z.enum(["NIK", "NIM"]),
    phone: z.string().min(8, "Nomor telepon minimal 8 digit").max(30),
    division: z.string().min(2, "Divisi penempatan wajib diisi").max(120),
    mentorId: z.string().uuid("PIC/Mentor wajib dipilih"),
    trackId: z.string().uuid("Jalur program wajib dipilih"),
    startDate: z.string().refine((v) => !Number.isNaN(Date.parse(v)), {
      message: "Tanggal mulai tidak valid",
    }),
    endDate: z.string().refine((v) => !Number.isNaN(Date.parse(v)), {
      message: "Tanggal selesai tidak valid",
    }),
    compensationAmount: z.coerce
      .number()
      .min(0, "Nominal kompensasi tidak boleh negatif"),
    workingHours: z.string().min(3, "Jam kerja wajib diisi").max(100),
  })
  .refine((data) => new Date(data.endDate) > new Date(data.startDate), {
    message: "Tanggal selesai harus lebih besar dari tanggal mulai",
    path: ["endDate"],
  });

export const interviewDecisionSchema = z.object({
  decision: z.enum(["DITERIMA", "DITOLAK"]),
  score: z.coerce.number().int().min(0).max(100).optional().nullable(),
  notes: z.string().max(2000).optional().nullable(),
});

export const approvalActionSchema = z
  .object({
    action: z.enum(["APPROVE", "REJECT"]),
    notes: z.string().max(2000).optional().nullable(),
  })
  .refine(
    (data) =>
      data.action !== "REJECT" ||
      (typeof data.notes === "string" && data.notes.trim().length > 0),
    {
      message: "Catatan (notes) wajib diisi saat menolak atau meminta revisi",
      path: ["notes"],
    }
  );

export const documentDraftUpdateSchema = z.object({
  customNotes: z.string().max(4000).optional().nullable(),
  startDate: z
    .string()
    .refine((v) => !Number.isNaN(Date.parse(v)))
    .optional(),
  endDate: z
    .string()
    .refine((v) => !Number.isNaN(Date.parse(v)))
    .optional(),
  compensationAmount: z.coerce.number().min(0).optional(),
  workingHours: z.string().min(3).max(100).optional(),
  division: z.string().min(2).max(120).optional(),
});

export type CandidateInput = z.infer<typeof candidateInputSchema>;
export type InterviewDecisionInput = z.infer<typeof interviewDecisionSchema>;
export type ApprovalActionInput = z.infer<typeof approvalActionSchema>;
export type DocumentDraftUpdateInput = z.infer<typeof documentDraftUpdateSchema>;

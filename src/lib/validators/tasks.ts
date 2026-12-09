import { z } from "zod";

export const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

export const hexColorSchema = z
  .string()
  .regex(HEX_COLOR_REGEX, "Warna HEX harus berformat #RRGGBB (contoh: #007BC8)")
  .transform((v) => v.toUpperCase());

export const taskCreateSchema = z.object({
  title: z.string().min(3, "Judul tugas minimal 3 karakter").max(255),
  description: z.string().max(4000).optional().nullable(),
  internId: z.string().uuid("Pemagang wajib dipilih"),
  status: z
    .enum(["BACKLOG", "TODO", "IN_PROGRESS", "IN_REVIEW", "DONE"])
    .optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).optional(),
  category: z.string().min(1).max(80).optional(),
  colorHex: hexColorSchema.optional(),
  dueDate: z
    .string()
    .refine((v) => !Number.isNaN(Date.parse(v)), {
      message: "Format tanggal tenggat tidak valid",
    })
    .optional()
    .nullable(),
  estimatedHours: z.coerce.number().min(0).max(999).optional().nullable(),
  actualHours: z.coerce.number().min(0).max(999).optional().nullable(),
});

export const taskUpdateSchema = z.object({
  title: z.string().min(3).max(255).optional(),
  description: z.string().max(4000).optional().nullable(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).optional(),
  category: z.string().min(1).max(80).optional(),
  colorHex: hexColorSchema.optional(),
  progressNotes: z.string().max(4000).optional().nullable(),
  dueDate: z
    .string()
    .refine((v) => !Number.isNaN(Date.parse(v)))
    .optional()
    .nullable(),
  estimatedHours: z.coerce.number().min(0).max(999).optional().nullable(),
  actualHours: z.coerce.number().min(0).max(999).optional().nullable(),
});

export const taskStatusSchema = z.object({
  status: z.enum([
    "BACKLOG",
    "TODO",
    "IN_PROGRESS",
    "IN_REVIEW",
    "DONE",
  ]),
  progressNotes: z.string().max(4000).optional().nullable(),
  actualHours: z.coerce.number().min(0).max(999).optional().nullable(),
});

export const taskValidateSchema = z
  .object({
    action: z.enum(["APPROVE", "REJECT"]),
    rejectionNotes: z.string().max(2000).optional().nullable(),
  })
  .refine(
    (data) =>
      data.action !== "REJECT" ||
      (typeof data.rejectionNotes === "string" &&
        data.rejectionNotes.trim().length > 0),
    {
      message: "Catatan penolakan (rejection_notes) wajib diisi saat menolak tugas ad-hoc",
      path: ["rejectionNotes"],
    }
  );

export type TaskCreateInput = z.infer<typeof taskCreateSchema>;
export type TaskUpdateInput = z.infer<typeof taskUpdateSchema>;
export type TaskStatusInput = z.infer<typeof taskStatusSchema>;
export type TaskValidateInput = z.infer<typeof taskValidateSchema>;

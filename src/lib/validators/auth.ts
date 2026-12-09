import { z } from "zod";

export const registerSchema = z
  .object({
    fullName: z.string().min(2, "Nama lengkap minimal 2 karakter").max(255),
    email: z.string().email("Format email tidak valid").max(255),
    password: z
      .string()
      .min(8, "Kata sandi minimal 8 karakter")
      .max(128, "Kata sandi maksimal 128 karakter"),
    confirmPassword: z.string().min(1, "Konfirmasi kata sandi wajib diisi"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Konfirmasi kata sandi tidak cocok",
    path: ["confirmPassword"],
  });

export type RegisterInput = z.infer<typeof registerSchema>;

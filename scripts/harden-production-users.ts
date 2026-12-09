import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";

const prisma = new PrismaClient();
const DEV_DEFAULT_PASSWORD = "Preston@2026!";

type Mode = "check" | "deactivate" | "rotate";

function parseMode(): Mode {
  const args = new Set(process.argv.slice(2));
  if (args.has("--deactivate")) return "deactivate";
  if (args.has("--rotate")) return "rotate";
  return "check";
}

async function main() {
  const mode = parseMode();
  const users = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      fullName: true,
      role: true,
      isActive: true,
      passwordHash: true,
    },
    orderBy: { email: "asc" },
  });

  const vulnerable: typeof users = [];
  for (const user of users) {
    if (!user.passwordHash) continue;
    const isDevPassword = await bcrypt.compare(
      DEV_DEFAULT_PASSWORD,
      user.passwordHash
    );
    if (isDevPassword) {
      vulnerable.push(user);
    }
  }

  console.log(
    `[PRESTON Production Hardening] Mode=${mode} | Total users=${users.length} | Menggunakan sandi dev=${vulnerable.length}`
  );

  if (vulnerable.length === 0) {
    console.log("Tidak ada akun yang menggunakan kata sandi development.");
    return;
  }

  for (const u of vulnerable) {
    if (mode === "check") {
      console.log(
        ` - [VULNERABLE] ${u.email} (${u.role}, isActive=${String(u.isActive)})`
      );
      continue;
    }

    if (mode === "deactivate") {
      await prisma.user.update({
        where: { id: u.id },
        data: { isActive: false },
      });
      console.log(` - [DEACTIVATED] ${u.email} (${u.role})`);
      continue;
    }

    const randomSecret = crypto.randomBytes(24).toString("base64url");
    const newHash = await bcrypt.hash(randomSecret, 12);
    await prisma.user.update({
      where: { id: u.id },
      data: { passwordHash: newHash },
    });
    console.log(` - [PASSWORD ROTATED] ${u.email} (${u.role})`);
  }

  if (mode === "check") {
    console.log(
      "\nJalankan dengan --deactivate untuk menonaktifkan akun dev, atau --rotate untuk mengacak kata sandinya."
    );
  }
}

main()
  .catch((err) => {
    console.error("[PRESTON Production Hardening] Error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

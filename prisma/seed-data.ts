import { randomBytes, scryptSync } from "node:crypto";
import type { PrismaClient } from "../src/generated/prisma/client";

export function validateSeedEnvironment(env: Readonly<Record<string, string | undefined>>): string {
  if (env.NODE_ENV === "production" || env.ALLOW_DEV_SEED !== "true") {
    throw new Error("Seed pengembangan ditolak. Gunakan ALLOW_DEV_SEED=true hanya untuk database pengembangan.");
  }
  const url = new URL(env.DATABASE_URL ?? "");
  if (url.protocol !== "mysql:" ||
      !["localhost", "127.0.0.1", "[::1]", "db"].includes(url.hostname)) {
    throw new Error("Seed akun contoh hanya diizinkan pada MySQL lokal.");
  }
  const password = env.SEED_DEV_PASSWORD;
  if (!password || password.length < 9) {
    throw new Error("Isi SEED_DEV_PASSWORD dengan minimal 9 karakter untuk akun pengembangan; jangan simpan password di repository.");
  }
  return password;
}

export function hashDevelopmentPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 }).toString("hex");
  return `scrypt$16384$8$1$${salt}$${hash}`;
}

export async function seedDevelopmentData(prisma: PrismaClient, password: string) {
  const letterTypes = [
    { code: "survei", name: "Surat Survei", description: "Pengajuan surat untuk kegiatan survei." },
    { code: "tugas", name: "Surat Tugas", description: "Pengajuan surat penugasan kegiatan." },
    { code: "izin", name: "Surat Izin", description: "Pengajuan surat izin kegiatan." },
    { code: "narasumber", name: "Surat Narasumber", description: "Pengajuan surat terkait kegiatan narasumber." },
    { code: "keterangan", name: "Surat Keterangan", description: "Pengajuan surat keterangan sesuai kebutuhan pemohon." },
  ];

  const accounts = [
    { email: "mahasiswa.dev@example.test", name: "Mahasiswa Contoh Pengembangan", role: "PEMOHON" as const,
      applicantType: "MAHASISWA" as const, nim: "DEV-MHS-0001", studyProgram: "Program Studi Contoh (Fiktif)" },
    { email: "dosen.dev@example.test", name: "Dosen Contoh Pengembangan", role: "PEMOHON" as const,
      applicantType: "DOSEN" as const, nip: "DEV-DOS-0001", academicUnit: "Unit Akademik Contoh (Fiktif)" },
    { email: "admin.dev@example.test", name: "Admin Contoh Pengembangan", role: "ADMIN_JURUSAN" as const },
    { email: "ketua.dev@example.test", name: "Ketua Contoh Pengembangan", role: "KETUA_JURUSAN" as const },
  ];

  // Hash di luar transaksi agar durasi lock singkat; salt berbeda per akun.
  const users = accounts.map((account) => ({ ...account, passwordHash: hashDevelopmentPassword(password) }));
  await prisma.$transaction(async (tx) => {
    // Unique key pada code/email membuat upsert aman dijalankan ulang.
    for (const letterType of letterTypes) {
      await tx.letterType.upsert({
        where: { code: letterType.code },
        update: {},
        // Persyaratan resmi belum diberikan; tidak mengarang persyaratan UNTAN.
        create: { ...letterType, requirements: [], isActive: true },
      });
    }
    for (const user of users) {
      await tx.user.upsert({ where: { email: user.email }, update: {}, create: user });
    }
  }, { timeout: 30_000 });
}

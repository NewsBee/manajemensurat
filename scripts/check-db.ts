import "dotenv/config";

import { getPrisma } from "../src/lib/prisma";

async function main() {
  const prisma = getPrisma();

  try {
    const result = await prisma.$queryRaw<Array<{ ok: number }>>`SELECT 1 AS ok`;
    if (result[0]?.ok !== 1) throw new Error("Hasil pemeriksaan tidak sesuai.");
    console.log("Koneksi MySQL melalui Prisma berhasil (SELECT 1).");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch(() => {
  // Jangan mencetak URL, kredensial, atau detail koneksi ke log.
  console.error(
    "Koneksi MySQL gagal. Periksa DATABASE_URL di .env, kredensial, port, dan apakah database sudah berjalan.",
  );
  process.exitCode = 1;
});

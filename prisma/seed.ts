import "dotenv/config";
import { getPrisma } from "../src/lib/prisma";
import { seedDevelopmentData, validateSeedEnvironment } from "./seed-data";

async function main() {
  const password = validateSeedEnvironment(process.env);
  const prisma = getPrisma();
  try {
    await seedDevelopmentData(prisma, password);
    console.log("Seed selesai: lima jenis surat dan empat akun fiktif tersedia. Data yang sudah ada tidak ditimpa.");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch(() => {
  console.error("Seed gagal. Periksa database/migrasi, ALLOW_DEV_SEED=true, NODE_ENV bukan production, dan SEED_DEV_PASSWORD minimal 9 karakter. Seed dibatasi ke host lokal; detail kredensial tidak dicetak.");
  process.exitCode = 1;
});

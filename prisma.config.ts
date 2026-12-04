import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "node --conditions=react-server --import tsx prisma/seed.ts",
  },
  datasource: {
    // Generate dan build tidak perlu database; perintah koneksi tetap perlu URL.
    url: process.env.DATABASE_URL ?? "",
  },
});

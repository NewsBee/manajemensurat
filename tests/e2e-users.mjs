import assert from "node:assert/strict";
import "dotenv/config";
import mariadb from "mariadb";
import { chromium } from "playwright";

const base = process.env.E2E_BASE_URL ?? "http://localhost:3004";
const databaseUrl = new URL(process.env.DATABASE_URL ?? "");
if (databaseUrl.protocol !== "mysql:" || !["localhost", "127.0.0.1"].includes(databaseUrl.hostname)) {
  throw new Error("Uji akun hanya boleh memakai MySQL lokal.");
}

const unique = Date.now().toString(36);
const email = `uji-mahasiswa-${unique}@example.test`;
const nim = `UJI-${unique}`;
const password = `Sandi-Uji-${unique}-aman`;
const db = await mariadb.createConnection({
  host: databaseUrl.hostname,
  port: Number(databaseUrl.port || 3306),
  user: decodeURIComponent(databaseUrl.username),
  password: decodeURIComponent(databaseUrl.password),
  database: databaseUrl.pathname.slice(1),
});
const browser = await chromium.launch({ headless: true, executablePath: process.env.E2E_BROWSER_PATH ?? "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" });

async function login(emailAddress, accountPassword) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(`${base}/login`);
  await page.locator('[name="email"]').fill(emailAddress);
  await page.locator('[name="password"]').fill(accountPassword);
  await page.getByRole("button", { name: "Masuk" }).click();
  await page.waitForURL(`${base}/dashboard`, { timeout: 15000 });
  return page;
}

try {
  const admin = await login("admin.dev@example.test", process.env.E2E_ADMIN_PASSWORD ?? "123qwerty");
  await admin.goto(`${base}/dashboard/pengguna`);
  await admin.getByRole("heading", { name: "Pengguna", exact: true }).waitFor();
  await admin.locator('[name="name"]').fill("Mahasiswa Uji Pembuatan Akun");
  await admin.locator('[name="email"]').fill(email);
  await admin.locator('[name="nim"]').fill(nim);
  await admin.locator('[name="studyProgram"]').fill("Arsitektur");
  await admin.locator('[name="password"]').fill(password);
  await admin.locator('[name="passwordConfirm"]').fill(password);
  await admin.getByRole("button", { name: "Buat akun" }).click();
  await admin.waitForURL(`${base}/dashboard/pengguna?created=1`, { timeout: 15000 });
  const rows = await db.query("SELECT id, role, applicantType, nim, passwordHash FROM users WHERE email = ?", [email]);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].role, "PEMOHON");
  assert.equal(rows[0].applicantType, "MAHASISWA");
  assert.equal(rows[0].nim, nim);
  assert.ok(rows[0].passwordHash.startsWith("scrypt$"));
  console.log("Lulus: admin membuat akun mahasiswa dengan hash di MySQL.");

  const student = await login(email, password);
  await student.goto(`${base}/dashboard/pengguna`);
  await student.waitForURL(`${base}/akses-ditolak`, { timeout: 15000 });
  console.log("Lulus: mahasiswa baru dapat login dan tidak dapat membuka halaman admin.");
} finally {
  await db.query("DELETE FROM users WHERE email = ? AND nim = ?", [email, nim]);
  await db.end();
  await browser.close();
}

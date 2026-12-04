import assert from "node:assert/strict";
import test from "node:test";
import { parseNewUser } from "../src/lib/new-user";
import { hashPassword, verifyPassword } from "../src/lib/password";

function studentForm(overrides: Record<string, string> = {}) {
  const form = new FormData();
  for (const [key, value] of Object.entries({
    email: "Baru@Example.test", name: "Mahasiswa Baru", role: "PEMOHON",
    applicantType: "MAHASISWA", nim: "D123456789", studyProgram: "Arsitektur",
    password: "kata-sandi-aman-123", passwordConfirm: "kata-sandi-aman-123",
    ...overrides,
  })) form.set(key, value);
  return form;
}

test("akun mahasiswa menyimpan identitas pemohon dan email dinormalisasi", () => {
  const parsed = parseNewUser(studentForm());
  assert.ok(parsed.data);
  assert.equal(parsed.data.email, "baru@example.test");
  assert.equal(parsed.data.applicantType, "MAHASISWA");
  assert.equal(parsed.data.nim, "D123456789");
  assert.equal(parsed.data.nip, null);
});

test("validasi server menolak peran palsu, NIM kosong, dan konfirmasi sandi keliru", () => {
  assert.equal(parseNewUser(studentForm({ role: "SUPER_ADMIN" })).error, "role");
  assert.equal(parseNewUser(studentForm({ nim: "" })).error, "student");
  assert.equal(parseNewUser(studentForm({ passwordConfirm: "berbeda" })).error, "confirm");
  assert.equal(parseNewUser(studentForm({ role: "PEMOHON", applicantType: "DOSEN" })).error, "lecturer");
});

test("hash akun baru dapat dipakai pemeriksa login dan menggunakan salt berbeda", () => {
  const password = "kata-sandi-aman-123";
  const first = hashPassword(password);
  const second = hashPassword(password);
  assert.notEqual(first, second);
  assert.ok(verifyPassword(password, first));
  assert.ok(!verifyPassword("salah", first));
});

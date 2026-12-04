import assert from "node:assert/strict";
import test from "node:test";
import { parseApplication, validateStored } from "../src/lib/application-form";

test("survei kelompok tersimpan dengan pengaju terpisah", () => {
  const form = new FormData();
  for (const [key, value] of Object.entries({ subject: "Survei", destination: "Instansi A", purpose: "Studi tapak", route: "JURUSAN", surveyLocation: "Lokasi A", surveyPurpose: "Observasi", surveyDate: "2026-12-10", participants: "Peserta Satu\nPeserta Dua" })) form.set(key, value);
  const parsed = parseApplication(form, "survei", true);
  assert.deepEqual((parsed.specificData as { participants: string[] }).participants, ["Peserta Satu", "Peserta Dua"]);
  validateStored({ ...parsed, letterType: { code: "survei" } });
  assert.throws(() => parseApplication(form, "tidak-ada", true));
});

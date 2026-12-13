import assert from "node:assert/strict";
import test from "node:test";
import type { Prisma } from "../src/generated/prisma/client";
import type { ApplicationStatus } from "../src/generated/prisma/enums";
import { transitionApplication, workflowRule } from "../src/lib/workflow";
import { applicantDocumentFilter, finalDocumentKind } from "../src/lib/document-policy";

function makeTx(initial: ApplicationStatus) {
  let status = initial;
  const history: Array<{ fromStatus: ApplicationStatus; toStatus: ApplicationStatus; visibility: string; note: string | null }> = [];
  const tx = {
    statusHistory: { create: async ({ data }: { data: (typeof history)[number] }) => { history.push(data); return { ...data, id: `history-${history.length}` }; } },
    user: { findMany: async () => [] },
    application: { updateMany: async ({ where, data }: { where: { status: ApplicationStatus }; data: { status: ApplicationStatus } }) => {
      if (where.status !== status) return { count: 0 };
      status = data.status;
      return { count: 1 };
    }, findUniqueOrThrow: async () => ({ applicantId: "pemohon" }) },
    pushEvent: { createMany: async () => ({ count: 1 }) },
  } as unknown as Prisma.TransactionClient;
  return { tx, history, get status() { return status; } };
}

test("perbaikan pemohon kembali ke antrean admin dengan nomor pengajuan yang sama", async () => {
  const state = makeTx("DIAJUKAN");
  await transitionApplication(state.tx, { id: "pengajuan-tetap", actorId: "admin", role: "ADMIN_JURUSAN", step: "MINTA_PERBAIKAN", from: "DIAJUKAN", note: "Perbaiki surat pengajuan asli." });
  assert.equal(state.status, "PERLU_PERBAIKAN_PEMOHON");
  assert.equal(state.history[0].visibility, "PEMOHON");
  await transitionApplication(state.tx, { id: "pengajuan-tetap", actorId: "pemohon", role: "PEMOHON", step: "KIRIM_ULANG", from: "PERLU_PERBAIKAN_PEMOHON", note: "Berkas diperbarui." });
  assert.equal(state.status, "DIAJUKAN");
  assert.deepEqual(state.history.map(h => h.fromStatus), ["DIAJUKAN", "PERLU_PERBAIKAN_PEMOHON"]);
  assert.throws(() => workflowRule("MINTA_PERBAIKAN", "KETUA_JURUSAN", "DIAJUKAN", "Alasan jelas"));
});

test("revisi redaksi ketua hanya untuk admin; persetujuan dan unggah tanda tangan terpisah", async () => {
  const state = makeTx("PEMERIKSAAN_KETUA");
  await transitionApplication(state.tx, { id: "p1", actorId: "ketua", role: "KETUA_JURUSAN", step: "MINTA_REVISI_DRAF", from: "PEMERIKSAAN_KETUA", note: "Perjelas paragraf kedua." });
  assert.equal(state.status, "PERLU_REVISI_DRAF");
  assert.equal(state.history[0].visibility, "INTERNAL");
  await transitionApplication(state.tx, { id: "p1", actorId: "admin", role: "ADMIN_JURUSAN", step: "AJUKAN_DRAF", from: "PERLU_REVISI_DRAF", note: "Versi baru siap diperiksa." });
  await transitionApplication(state.tx, { id: "p1", actorId: "ketua", role: "KETUA_JURUSAN", step: "SETUJUI_DRAF", from: "PEMERIKSAAN_KETUA", note: "Disetujui." });
  assert.equal(state.status, "MENUNGGU_TANDA_TANGAN");
  assert.equal(state.history.at(-1)?.visibility, "INTERNAL");
  await transitionApplication(state.tx, { id: "p1", actorId: "admin", role: "ADMIN_JURUSAN", step: "CATAT_TANDA_TANGAN", from: "MENUNGGU_TANDA_TANGAN", route: "FAKULTAS", note: "File bertanda tangan diterima." });
  assert.equal(state.status, "PENGANTAR_FAKULTAS_SIAP");
  assert.equal(state.history.length, 4);
  assert.throws(() => workflowRule("SERAHKAN_HASIL", "ADMIN_JURUSAN", "PENGANTAR_FAKULTAS_SIAP", ""));
  assert.throws(() => workflowRule("MINTA_REVISI_DRAF", "KETUA_JURUSAN", "PEMERIKSAAN_KETUA", ""));
});

test("perubahan draf yang disetujui wajib masuk pemeriksaan ulang", async () => {
  const state = makeTx("MENUNGGU_TANDA_TANGAN");
  await transitionApplication(state.tx, { id: "p2", actorId: "admin", role: "ADMIN_JURUSAN", step: "UBAH_DRAF_DISETUJUI", from: "MENUNGGU_TANDA_TANGAN", note: "Redaksi diperbarui." });
  assert.equal(state.status, "PENYUSUNAN_DRAF");
  assert.equal(state.history[0].visibility, "INTERNAL");
  await assert.rejects(() => transitionApplication(state.tx, { id: "p2", actorId: "admin", role: "ADMIN_JURUSAN", step: "CATAT_TANDA_TANGAN", from: "MENUNGGU_TANDA_TANGAN", route: "JURUSAN" }));
  await transitionApplication(state.tx, { id: "p2", actorId: "admin", role: "ADMIN_JURUSAN", step: "AJUKAN_DRAF", from: "PENYUSUNAN_DRAF" });
  assert.equal(state.status, "PEMERIKSAAN_KETUA");
});

test("pengantar fakultas dikirim hingga hasil digital diterima tanpa selesai saat pengiriman", async () => {
  const state = makeTx("PENGANTAR_FAKULTAS_SIAP");
  const act = (step: Parameters<typeof transitionApplication>[1]["step"], role: Parameters<typeof transitionApplication>[1]["role"], from: ApplicationStatus, note = "") => transitionApplication(state.tx, { id: "p3", actorId: role, role, step, from, note });
  await act("KIRIM_FAKULTAS", "ADMIN_JURUSAN", "PENGANTAR_FAKULTAS_SIAP", "Pengantar dikirim.");
  assert.equal(state.status, "DIKIRIM_KE_FAKULTAS");
  assert.notEqual(state.status, "SELESAI");
  await act("KONFIRMASI_FAKULTAS", "ADMIN_JURUSAN", "DIKIRIM_KE_FAKULTAS");
  await act("MINTA_KELENGKAPAN_PEMOHON", "ADMIN_JURUSAN", "DITERIMA_FAKULTAS", "Lampirkan jadwal kegiatan.");
  assert.equal(state.history.at(-1)?.visibility, "PEMOHON");
  await act("KIRIM_KELENGKAPAN", "PEMOHON", "PERLU_KELENGKAPAN_FAKULTAS_PEMOHON");
  await act("TINDAKLANJUT_KELENGKAPAN", "ADMIN_JURUSAN", "PERLU_KELENGKAPAN_FAKULTAS_ADMIN");
  await act("CATAT_HASIL_FAKULTAS", "ADMIN_JURUSAN", "DIPROSES_FAKULTAS");
  await act("SERAHKAN_HASIL", "ADMIN_JURUSAN", "HASIL_FAKULTAS_DITERIMA");
  assert.equal(state.status, "HASIL_TERSEDIA");
  await act("KONFIRMASI_DIGITAL", "PEMOHON", "HASIL_TERSEDIA");
  assert.equal(state.status, "SELESAI");
  assert.equal(finalDocumentKind("FAKULTAS"), "HASIL_AKHIR_FAKULTAS");
  assert.equal(finalDocumentKind("JURUSAN"), "SURAT_JURUSAN_DITANDATANGANI");
  const filter = JSON.stringify(applicantDocumentFilter("pemohon"));
  assert.ok(filter.includes("HASIL_AKHIR_FAKULTAS"));
  assert.ok(!filter.includes("PENGANTAR_FAKULTAS_DITANDATANGANI"));
  assert.ok(filter.includes('"DIGITAL"'));
});

test("hasil fisik jurusan selesai setelah admin mencatat pengambilan", async () => {
  const state = makeTx("SURAT_JURUSAN_SIAP");
  await transitionApplication(state.tx, { id: "p4", actorId: "admin", role: "ADMIN_JURUSAN", step: "SERAHKAN_HASIL", from: "SURAT_JURUSAN_SIAP" });
  assert.equal(state.status, "HASIL_TERSEDIA");
  await transitionApplication(state.tx, { id: "p4", actorId: "admin", role: "ADMIN_JURUSAN", step: "CATAT_AMBIL_FISIK", from: "HASIL_TERSEDIA" });
  assert.equal(state.status, "SELESAI");
});

"use server";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/access";
import { getPrisma } from "@/lib/prisma";
import { transitionApplication } from "@/lib/workflow";
import { removePrivate, storePrivate, validateFile } from "@/lib/private-files";
import type { ValidFile } from "@/lib/private-files";

const detail = (id: string, message: string): never => redirect(`/dashboard/pengajuan/${id}?message=${encodeURIComponent(message)}`);
const text = (form: FormData, key: string, max = 2000) => {
  const value = String(form.get(key) ?? "").trim();
  if (value.length > max) throw new Error("Isian terlalu panjang.");
  return value;
};
export async function reviewApplication(form: FormData) {
  const user = await requireUser(["ADMIN_JURUSAN"]);
  const id = text(form, "id", 36), decision = text(form, "decision", 20), note = text(form, "note");
  const route = text(form, "route", 20);
  if (!["JURUSAN", "FAKULTAS"].includes(route)) detail(id, "Pilih jalur pemrosesan.");
  const step = decision === "terima" ? "TERIMA" : decision === "perbaiki" ? "MINTA_PERBAIKAN" : decision === "tolak" ? "TOLAK" : null;
  if (!step) detail(id, "Pilihan tidak dikenal.");
  try {
    await getPrisma().$transaction(async tx => {
      const app = await tx.application.findFirst({ where: { id, status: "DIAJUKAN" }, select: { applicantId: true } });
      if (!app) throw new Error("Pengajuan tidak menunggu verifikasi.");
      await transitionApplication(tx, { id, actorId: user.id, role: user.role, step: step!, from: "DIAJUKAN", note, route: route as "JURUSAN" | "FAKULTAS" });
      if (step === "MINTA_PERBAIKAN") await tx.notification.create({ data: { userId: app.applicantId, applicationId: id, message: `Pengajuan perlu diperbaiki: ${note.slice(0, 220)}` } });
    });
  } catch (error) { detail(id, error instanceof Error ? error.message : "Tindakan gagal."); }
  detail(id, "Keputusan tersimpan.");
}
export async function saveDraft(form: FormData) {
  const user = await requireUser(["ADMIN_JURUSAN"]);
  const id = text(form, "id", 36);
  const recipient = text(form, "recipient", 250), subject = text(form, "subject", 250), body = text(form, "body", 10000), closing = text(form, "closing", 2000);
  if (!recipient || !subject || !body || !closing) detail(id, "Lengkapi isi surat.");
  try {
    await getPrisma().$transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM applications WHERE id = ${id} FOR UPDATE`;
      const app = await tx.application.findFirst({ where: { id, status: { in: ["PENYUSUNAN_DRAF", "PERLU_REVISI_DRAF", "MENUNGGU_TANDA_TANGAN"] } }, select: { status: true } });
      if (!app) throw new Error("Pengajuan tidak siap disusun.");
      const latest = await tx.letterDraft.findFirst({ where: { applicationId: id }, orderBy: { version: "desc" }, select: { version: true } });
      if (app.status === "MENUNGGU_TANDA_TANGAN") await transitionApplication(tx, { id, actorId: user.id, role: user.role, step: "UBAH_DRAF_DISETUJUI", from: app.status, note: "Draf disunting setelah persetujuan; perlu pemeriksaan ulang." });
      await tx.letterDraft.create({ data: { applicationId: id, version: (latest?.version ?? 0) + 1, recipient, subject, body, closing, createdById: user.id } });
    });
  } catch (error) { detail(id, error instanceof Error ? error.message : "Draf gagal disimpan."); }
  detail(id, "Versi draf baru tersimpan.");
}
export async function submitDraft(form: FormData) {
  const user = await requireUser(["ADMIN_JURUSAN"]);
  const id = text(form, "id", 36);
  try {
    await getPrisma().$transaction(async tx => {
      const app = await tx.application.findFirst({ where: { id }, select: { status: true } });
      if (!app || !["PENYUSUNAN_DRAF", "PERLU_REVISI_DRAF"].includes(app.status)) throw new Error("Status tidak sesuai.");
      const draft = await tx.letterDraft.findFirst({ where: { applicationId: id }, orderBy: { version: "desc" } });
      if (!draft || draft.status !== "DISUSUN") throw new Error("Simpan versi draf baru terlebih dahulu.");
      const changed = await tx.letterDraft.updateMany({ where: { id: draft.id, status: "DISUSUN" }, data: { status: "DIPERIKSA" } });
      if (!changed.count) throw new Error("Draf sudah berubah.");
      await transitionApplication(tx, { id, actorId: user.id, role: user.role, step: "AJUKAN_DRAF", from: app.status, note: `Draf versi ${draft.version} dikirim untuk pemeriksaan.` });
    });
  } catch (error) { detail(id, error instanceof Error ? error.message : "Pengiriman draf gagal."); }
  detail(id, "Draf masuk antrean Ketua Jurusan.");
}
export async function reviewDraft(form: FormData) {
  const user = await requireUser(["KETUA_JURUSAN"]);
  const id = text(form, "id", 36), decision = text(form, "decision", 20), note = text(form, "note");
  if (decision !== "setujui" && decision !== "revisi") detail(id, "Pilihan tidak dikenal.");
  try {
    await getPrisma().$transaction(async tx => {
      const draft = await tx.letterDraft.findFirst({ where: { applicationId: id }, orderBy: { version: "desc" } });
      if (!draft || draft.status !== "DIPERIKSA") throw new Error("Draf tidak sedang diperiksa.");
      const step = decision === "setujui" ? "SETUJUI_DRAF" : "MINTA_REVISI_DRAF";
      // Validasi alasan sebelum mengubah draf.
      await transitionApplication(tx, { id, actorId: user.id, role: user.role, step, from: "PEMERIKSAAN_KETUA", note: decision === "setujui" ? `Draf versi ${draft.version} disetujui.` : note });
      const changed = await tx.letterDraft.updateMany({ where: { id: draft.id, status: "DIPERIKSA" }, data: { status: decision === "setujui" ? "DISETUJUI" : "PERLU_REVISI", reviewedById: user.id, reviewedAt: new Date(), reviewNote: note || null } });
      if (!changed.count) throw new Error("Draf sudah berubah.");
    });
  } catch (error) { detail(id, error instanceof Error ? error.message : "Pemeriksaan gagal."); }
  detail(id, decision === "setujui" ? "Draf disetujui. Menunggu tanda tangan manual." : "Revisi redaksi dikirim ke Admin Jurusan.");
}
export async function saveLetterhead(form: FormData) {
  const user = await requireUser(["ADMIN_JURUSAN"]);
  const heading = text(form, "heading", 250), addressLine = text(form, "addressLine", 250);
  if (!heading) redirect("/dashboard/kop?error=1");
  await getPrisma().letterheadConfig.upsert({ where: { id: 1 }, create: { id: 1, heading, addressLine, updatedById: user.id }, update: { heading, addressLine, updatedById: user.id } });
  redirect("/dashboard/kop?saved=1");
}
export async function recordSignedLetter(form: FormData) {
  const user = await requireUser(["ADMIN_JURUSAN"]);
  const id = text(form, "id", 36), officialNumber = text(form, "officialNumber", 191), date = text(form, "letterDate", 20);
  const letterDate = /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(`${date}T00:00:00Z`) : new Date(NaN);
  if (!officialNumber || Number.isNaN(letterDate.getTime()) || letterDate.toISOString().slice(0, 10) !== date || form.get("confirmed") !== "yes") detail(id, "Isi nomor, tanggal yang valid, dan konfirmasi tanda tangan manual.");
  const file = form.get("file");
  if (!(file instanceof File)) detail(id, "Pilih surat bertanda tangan.");
  let checked: ValidFile | null = null;
  try { checked = await validateFile(file as File); } catch (error) { detail(id, error instanceof Error ? error.message : "Berkas tidak valid."); }
  if (!checked) detail(id, "Berkas tidak valid.");
  const fileData = checked as ValidFile;
  const stored = await storePrivate(fileData);
  try {
    await getPrisma().$transaction(async tx => {
      const app = await tx.application.findFirst({ where: { id, status: "MENUNGGU_TANDA_TANGAN" }, include: { applicant: { select: { name: true } } } });
      const draft = await tx.letterDraft.findFirst({ where: { applicationId: id }, orderBy: { version: "desc" } });
      if (!app || !draft || draft.status !== "DISETUJUI") throw new Error("Draf yang disetujui tidak tersedia.");
      const kind = app.route === "JURUSAN" ? "SURAT_JURUSAN_DITANDATANGANI" : "PENGANTAR_FAKULTAS_DITANDATANGANI";
      const document = await tx.document.create({ data: { applicationId: id, kind, title: draft.subject, issuer: "Jurusan Arsitektur UNTAN", officialNumber, letterDate, versions: { create: { version: 1, originalFileName: fileData.name, mimeType: fileData.mime, sizeBytes: BigInt(fileData.bytes.length), sha256: fileData.sha256, storageBucket: stored.bucket, storageKey: stored.key, uploadedById: user.id } } } });
      await tx.agendaEntry.create({ data: { direction: "KELUAR", documentId: document.id, documentVersion: 1, letterNumber: officialNumber, agendaDate: new Date(), letterDate, sender: "Jurusan Arsitektur UNTAN", recipient: draft.recipient, subject: draft.subject, recordedById: user.id } });
      await transitionApplication(tx, { id, actorId: user.id, role: user.role, step: "CATAT_TANDA_TANGAN", from: "MENUNGGU_TANDA_TANGAN", route: app.route, note: "Surat bertanda tangan diunggah dan dicatat dalam agenda keluar." });
    });
  } catch (error) { await removePrivate(stored.location); detail(id, error instanceof Error ? error.message : "Pencatatan surat gagal."); }
  detail(id, "Surat bertanda tangan tercatat dalam agenda keluar.");
}

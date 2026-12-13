"use server";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/access";
import { getPrisma } from "@/lib/prisma";
import { parseApplication, validateStored } from "@/lib/application-form";
import { removePrivate, storePrivate, validateFile } from "@/lib/private-files";
import type { ValidFile } from "@/lib/private-files";
import { transitionApplication } from "@/lib/workflow";
import { enqueueStatusPush, schedulePushDispatch } from "@/lib/push-events";

const go = (id: string, message: string): never => redirect(`/dashboard/pengajuan/${id}?message=${encodeURIComponent(message)}`);
export async function saveApplication(form: FormData) {
  const user = await requireUser(["PEMOHON"]);
  const prisma = getPrisma();
  const id = String(form.get("applicationId") ?? "");
  const type = await prisma.letterType.findFirst({ where: { id: String(form.get("letterTypeId") ?? ""), isActive: true }, select: { id: true, code: true } });
  if (!type) redirect("/dashboard/pengajuan/baru?error=jenis");
  let data;
  try { data = parseApplication(form, type.code, false); }
  catch { redirect(id ? `/dashboard/pengajuan/${id}?message=isian` : "/dashboard/pengajuan/baru?error=isian"); }
  if (id) {
    const changed = await prisma.application.updateMany({ where: { id, applicantId: user.id, status: { in: ["DRAF", "PERLU_PERBAIKAN_PEMOHON"] } }, data: { ...data, letterTypeId: type.id } });
    if (!changed.count) redirect("/akses-ditolak");
    go(id, "Draf tersimpan.");
  }
  const created = await prisma.application.create({ data: { ...data, letterTypeId: type.id, applicantId: user.id, status: "DRAF" } });
  go(created.id, "Draf tersimpan.");
}
export async function uploadApplicationFile(form: FormData) {
  const user = await requireUser(["PEMOHON"]);
  const id = String(form.get("applicationId") ?? "");
  const kind = form.get("kind");
  if (kind !== "SURAT_PENGAJUAN_ASLI" && kind !== "LAMPIRAN_PENDUKUNG") redirect("/akses-ditolak");
  const prisma = getPrisma();
  const allowed = kind === "LAMPIRAN_PENDUKUNG" ? ["DRAF", "PERLU_PERBAIKAN_PEMOHON", "PERLU_KELENGKAPAN_FAKULTAS_PEMOHON"] as const : ["DRAF", "PERLU_PERBAIKAN_PEMOHON"] as const;
  const application = await prisma.application.findFirst({ where: { id, applicantId: user.id, status: { in: [...allowed] } }, select: { id: true } });
  if (!application) redirect("/akses-ditolak");
  const file = form.get("file");
  if (!(file instanceof File)) go(id, "Pilih berkas PDF, JPG, atau PNG.");
  let valid: ValidFile | null = null;
  try { valid = await validateFile(file as File); } catch (e) { go(id, e instanceof Error ? e.message : "Berkas tidak valid."); }
  if (!valid) go(id, "Berkas tidak valid.");
  const fileData = valid as ValidFile;
  const stored = await storePrivate(fileData);
  try {
    await prisma.$transaction(async tx => {
      // Row lock serializes submit and upload for this application.
      await tx.$queryRaw`SELECT id FROM applications WHERE id = ${id} AND applicantId = ${user.id} FOR UPDATE`;
      const current = await tx.application.findFirst({ where: { id, applicantId: user.id, status: { in: [...allowed] } }, select: { id: true } });
      if (!current) throw new Error("Draf tidak tersedia.");
      await tx.document.create({ data: { applicationId: id, kind, title: fileData.name, versions: { create: { version: 1, originalFileName: fileData.name, mimeType: fileData.mime, sizeBytes: BigInt(fileData.bytes.length), sha256: fileData.sha256, storageBucket: stored.bucket, storageKey: stored.key, uploadedById: user.id } } } });
    });
  } catch { await removePrivate(stored.location); go(id, "Unggah gagal. Coba lagi."); }
  go(id, "Berkas tersimpan.");
}
export async function submitApplication(form: FormData) {
  const user = await requireUser(["PEMOHON"]);
  const id = String(form.get("applicationId") ?? "");
  const prisma = getPrisma();
  const draft = await prisma.application.findFirst({ where: { id, applicantId: user.id }, include: { letterType: { select: { code: true } } } });
  if (!draft) redirect("/akses-ditolak");
  if (draft.status !== "DRAF" && draft.status !== "PERLU_PERBAIKAN_PEMOHON") go(id, "Pengajuan sudah dikirim.");
  try { validateStored(draft); } catch { go(id, "Lengkapi semua isian sebelum mengirim."); }
  await prisma.$transaction(async tx => {
    if (draft.status === "PERLU_PERBAIKAN_PEMOHON") {
      const current = await tx.application.findFirst({ where: { id, applicantId: user.id, status: "PERLU_PERBAIKAN_PEMOHON" }, select: { id: true } });
      if (current) await transitionApplication(tx, { id, actorId: user.id, role: user.role, step: "KIRIM_ULANG", from: "PERLU_PERBAIKAN_PEMOHON", note: "Perbaikan pengajuan dikirim ulang." });
    } else {
      const changed = await tx.application.updateMany({ where: { id, applicantId: user.id, status: "DRAF" }, data: { status: "DIAJUKAN", submittedAt: new Date() } });
      if (changed.count) {
        const history = await tx.statusHistory.create({ data: { applicationId: id, actorId: user.id, toStatus: "DIAJUKAN", visibility: "PEMOHON", note: "Pengajuan dikirim; menunggu verifikasi admin." } });
        await enqueueStatusPush(tx, { historyId: history.id, applicationId: id, status: "DIAJUKAN" });
        schedulePushDispatch();
      }
    }
  });
  go(id, "Pengajuan berhasil dikirim.");
}

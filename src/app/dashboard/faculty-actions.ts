"use server";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/access";
import { getPrisma } from "@/lib/prisma";
import { transitionApplication } from "@/lib/workflow";
import { removePrivate, storePrivate, validateFile } from "@/lib/private-files";
import type { ValidFile } from "@/lib/private-files";
import { finalDocumentKind } from "@/lib/document-policy";

const go = (id: string, message: string): never => redirect(`/dashboard/pengajuan/${id}?message=${encodeURIComponent(message)}`);
function field(form: FormData, key: string, max = 250) {
  const value = String(form.get(key) ?? "").trim();
  if (value.length > max) throw new Error("Isian terlalu panjang.");
  return value;
}
function day(value: string) {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00Z`) : new Date(NaN);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) throw new Error("Tanggal tidak valid.");
  return date;
}
async function optionalFile(form: FormData, key: string) {
  const file = form.get(key);
  if (!(file instanceof File) || !file.size) return null;
  return validateFile(file);
}
async function requiredFile(form: FormData, key: string) {
  const file = await optionalFile(form, key);
  if (!file) throw new Error("Pilih berkas PDF, JPG, atau PNG.");
  return file;
}
function versionData(file: ValidFile, stored: { bucket: string; key: string }, userId: string) {
  return { version: 1, originalFileName: file.name, mimeType: file.mime, sizeBytes: BigInt(file.bytes.length), sha256: file.sha256, storageBucket: stored.bucket, storageKey: stored.key, uploadedById: userId };
}

export async function dispatchFaculty(form: FormData) {
  const user = await requireUser(["ADMIN_JURUSAN"]);
  const id = field(form, "id", 36);
  let stored: Awaited<ReturnType<typeof storePrivate>> | null = null;
  try {
    const sentAt = day(field(form, "sentAt", 10));
    const recipientUnit = field(form, "recipientUnit");
    const channel = field(form, "channel", 100);
    const reference = field(form, "reference", 191);
    if (!recipientUnit || !channel) throw new Error("Isi tujuan dan media pengiriman.");
    const evidence = await optionalFile(form, "evidence");
    if (evidence) stored = await storePrivate(evidence);
    await getPrisma().$transaction(async tx => {
      const app = await tx.application.findFirst({ where: { id, route: "FAKULTAS", status: "PENGANTAR_FAKULTAS_SIAP" } });
      if (!app) throw new Error("Pengantar fakultas belum siap.");
      const document = await tx.document.findFirst({ where: { applicationId: id, kind: "PENGANTAR_FAKULTAS_DITANDATANGANI", agendaEntries: { some: { direction: "KELUAR" } } }, include: { versions: { orderBy: { version: "desc" }, take: 1 } } });
      if (!document?.versions[0]) throw new Error("Pengantar bertanda tangan belum terarsip.");
      let evidenceDocumentId: string | undefined;
      if (evidence && stored) {
        const proof = await tx.document.create({ data: { applicationId: id, kind: "BUKTI_PENGIRIMAN_FAKULTAS", title: evidence.name, versions: { create: versionData(evidence, stored, user.id) } } });
        evidenceDocumentId = proof.id;
      }
      await tx.facultyDispatch.create({ data: { documentId: document.id, documentVersion: document.versions[0].version, sentAt, recipientUnit, channel, externalReference: reference || null, evidenceDocumentId, recordedById: user.id } });
      await transitionApplication(tx, { id, actorId: user.id, role: user.role, step: "KIRIM_FAKULTAS", from: "PENGANTAR_FAKULTAS_SIAP", note: `Pengantar dikirim ke ${recipientUnit} melalui ${channel}.` });
    });
  } catch (error) { if (stored) await removePrivate(stored.location); go(id, error instanceof Error ? error.message : "Pencatatan pengiriman gagal."); }
  go(id, "Pengiriman ke fakultas tercatat. Pengajuan masih berjalan.");
}

export async function confirmFacultyReceipt(form: FormData) {
  const user = await requireUser(["ADMIN_JURUSAN"]);
  const id = field(form, "id", 36);
  try {
    const receivedAt = day(field(form, "receivedAt", 10));
    const receivedBy = field(form, "receivedBy", 191);
    const evidence = field(form, "evidence", 500);
    if (!evidence) throw new Error("Isi rujukan konfirmasi yang benar-benar diterima.");
    await getPrisma().$transaction(async tx => {
      const app = await tx.application.findFirst({ where: { id, route: "FAKULTAS", status: { in: ["DIKIRIM_KE_FAKULTAS", "DIPROSES_FAKULTAS", "PERLU_KELENGKAPAN_FAKULTAS_PEMOHON", "PERLU_KELENGKAPAN_FAKULTAS_ADMIN"] } } });
      const dispatch = await tx.facultyDispatch.findFirst({ where: { document: { applicationId: id, kind: "PENGANTAR_FAKULTAS_DITANDATANGANI" } }, orderBy: { recordedAt: "desc" } });
      if (!app || !dispatch || dispatch.receiptConfirmedAt) throw new Error("Pengiriman belum tersedia atau sudah dikonfirmasi.");
      if (receivedAt < dispatch.sentAt) throw new Error("Tanggal diterima mendahului tanggal kirim.");
      const changed = await tx.facultyDispatch.updateMany({ where: { id: dispatch.id, receiptConfirmedAt: null }, data: { receiptConfirmedAt: receivedAt, receivedBy: receivedBy || null, receiptEvidence: evidence, receiptRecordedById: user.id, receiptRecordedAt: new Date() } });
      if (!changed.count) throw new Error("Konfirmasi sudah dicatat.");
      if (app.status === "DIKIRIM_KE_FAKULTAS") await transitionApplication(tx, { id, actorId: user.id, role: user.role, step: "KONFIRMASI_FAKULTAS", from: "DIKIRIM_KE_FAKULTAS", note: "Penerimaan pengantar dikonfirmasi berdasarkan informasi yang diterima admin." });
    });
  } catch (error) { go(id, error instanceof Error ? error.message : "Konfirmasi gagal."); }
  go(id, "Konfirmasi penerimaan fakultas tercatat.");
}

export async function requestFacultyCompleteness(form: FormData) {
  const user = await requireUser(["ADMIN_JURUSAN"]);
  const id = field(form, "id", 36);
  try {
    const actor = field(form, "actor", 20);
    const note = field(form, "note", 2000);
    if (actor !== "PEMOHON" && actor !== "ADMIN") throw new Error("Pilih pihak yang menindaklanjuti.");
    await getPrisma().$transaction(async tx => {
      const app = await tx.application.findFirst({ where: { id, route: "FAKULTAS", status: { in: ["DIKIRIM_KE_FAKULTAS", "DITERIMA_FAKULTAS", "DIPROSES_FAKULTAS"] } } });
      if (!app) throw new Error("Tahap fakultas tidak sesuai.");
      await transitionApplication(tx, { id, actorId: user.id, role: user.role, step: actor === "PEMOHON" ? "MINTA_KELENGKAPAN_PEMOHON" : "MINTA_KELENGKAPAN_ADMIN", from: app.status, note });
      if (actor === "PEMOHON") await tx.notification.create({ data: { userId: app.applicantId, applicationId: id, message: `Fakultas meminta kelengkapan: ${note.slice(0, 210)}` } });
    });
  } catch (error) { go(id, error instanceof Error ? error.message : "Permintaan kelengkapan gagal."); }
  go(id, "Permintaan kelengkapan tercatat.");
}

export async function submitFacultyCompleteness(form: FormData) {
  const user = await requireUser(["PEMOHON"]);
  const id = field(form, "id", 36);
  try {
    await getPrisma().$transaction(async tx => {
      const app = await tx.application.findFirst({ where: { id, applicantId: user.id, route: "FAKULTAS", status: "PERLU_KELENGKAPAN_FAKULTAS_PEMOHON" } });
      if (!app) throw new Error("Permintaan kelengkapan tidak tersedia.");
      await transitionApplication(tx, { id, actorId: user.id, role: user.role, step: "KIRIM_KELENGKAPAN", from: app.status, note: "Kelengkapan dikirim kepada Admin Jurusan untuk diteruskan." });
    });
  } catch (error) { go(id, error instanceof Error ? error.message : "Pengiriman kelengkapan gagal."); }
  go(id, "Kelengkapan masuk antrean Admin Jurusan.");
}

export async function followupFacultyCompleteness(form: FormData) {
  const user = await requireUser(["ADMIN_JURUSAN"]);
  const id = field(form, "id", 36);
  try {
    const note = field(form, "note", 2000);
    if (note.length < 5) throw new Error("Catat tindak lanjut secara spesifik.");
    await getPrisma().$transaction(async tx => {
      const app = await tx.application.findFirst({ where: { id, route: "FAKULTAS", status: "PERLU_KELENGKAPAN_FAKULTAS_ADMIN" } });
      if (!app) throw new Error("Kelengkapan tidak menunggu admin.");
      await transitionApplication(tx, { id, actorId: user.id, role: user.role, step: "TINDAKLANJUT_KELENGKAPAN", from: app.status, note });
    });
  } catch (error) { go(id, error instanceof Error ? error.message : "Tindak lanjut gagal."); }
  go(id, "Tindak lanjut kelengkapan tercatat.");
}

export async function recordFacultyResult(form: FormData) {
  const user = await requireUser(["ADMIN_JURUSAN"]);
  const id = field(form, "id", 36);
  let stored: Awaited<ReturnType<typeof storePrivate>> | null = null;
  try {
    const issuer = field(form, "issuer", 191), officialNumber = field(form, "officialNumber", 191);
    const letterDate = day(field(form, "letterDate", 10)), receivedAt = day(field(form, "receivedAt", 10));
    if (!issuer || !officialNumber || form.get("stamped") !== "yes") throw new Error("Isi penerbit, nomor, dan konfirmasi cap pada surat akhir.");
    const file = await requiredFile(form, "file");
    stored = await storePrivate(file);
    await getPrisma().$transaction(async tx => {
      const app = await tx.application.findFirst({ where: { id, route: "FAKULTAS", status: { in: ["DIKIRIM_KE_FAKULTAS", "DITERIMA_FAKULTAS", "DIPROSES_FAKULTAS"] } } });
      if (!app) throw new Error("Pengajuan tidak menunggu hasil fakultas.");
      const dispatch = await tx.facultyDispatch.findFirst({ where: { document: { applicationId: id, kind: "PENGANTAR_FAKULTAS_DITANDATANGANI" } } });
      if (!dispatch) throw new Error("Pengiriman pengantar belum tercatat.");
      if (receivedAt < dispatch.sentAt) throw new Error("Tanggal hasil diterima mendahului pengiriman pengantar.");
      const document = await tx.document.create({ data: { applicationId: id, kind: "HASIL_AKHIR_FAKULTAS", title: app.subject, issuer, officialNumber, letterDate, versions: { create: versionData(file, stored!, user.id) } } });
      await tx.agendaEntry.create({ data: { direction: "MASUK", documentId: document.id, documentVersion: 1, letterNumber: officialNumber, agendaDate: receivedAt, letterDate, sender: issuer, recipient: "Jurusan Arsitektur UNTAN", subject: app.subject, recordedById: user.id } });
      await transitionApplication(tx, { id, actorId: user.id, role: user.role, step: "CATAT_HASIL_FAKULTAS", from: app.status, note: `Surat akhir fakultas diterima jurusan pada ${receivedAt.toISOString().slice(0, 10)}.` });
    });
  } catch (error) { if (stored) await removePrivate(stored.location); go(id, error instanceof Error ? error.message : "Pencatatan hasil gagal."); }
  go(id, "Surat akhir fakultas dan agenda masuk tercatat.");
}

export async function provideResult(form: FormData) {
  const user = await requireUser(["ADMIN_JURUSAN"]);
  const id = field(form, "id", 36);
  try {
    const method = field(form, "method", 20);
    if (method !== "DIGITAL" && method !== "FISIK") throw new Error("Pilih cara penyerahan.");
    await getPrisma().$transaction(async tx => {
      const app = await tx.application.findFirst({ where: { id, status: { in: ["SURAT_JURUSAN_SIAP", "HASIL_FAKULTAS_DITERIMA"] } }, include: { applicant: { select: { name: true } } } });
      if (!app || (app.route === "JURUSAN" && app.status !== "SURAT_JURUSAN_SIAP") || (app.route === "FAKULTAS" && app.status !== "HASIL_FAKULTAS_DITERIMA")) throw new Error("Hasil akhir belum siap.");
      const document = await tx.document.findFirst({ where: { applicationId: id, kind: finalDocumentKind(app.route), agendaEntries: { some: { direction: app.route === "JURUSAN" ? "KELUAR" : "MASUK" } } }, include: { versions: { orderBy: { version: "desc" }, take: 1 } } });
      if (!document?.versions[0]) throw new Error("Dokumen akhir belum terarsip.");
      await tx.resultDelivery.create({ data: { documentId: document.id, documentVersion: document.versions[0].version, deliveredAt: new Date(), recipientName: app.applicant.name, channel: method, recordedById: user.id } });
      await transitionApplication(tx, { id, actorId: user.id, role: user.role, step: "SERAHKAN_HASIL", from: app.status, note: method === "DIGITAL" ? "Hasil digital tersedia untuk diunduh pemohon." : "Hasil fisik siap diambil pemohon." });
      await tx.notification.create({ data: { userId: app.applicantId, applicationId: id, message: method === "DIGITAL" ? "Hasil surat tersedia untuk diunduh. Konfirmasi setelah menerimanya." : "Dokumen fisik siap diambil di jurusan." } });
    });
  } catch (error) { go(id, error instanceof Error ? error.message : "Penyediaan hasil gagal."); }
  go(id, "Hasil tersedia. Pengajuan belum selesai sampai penerimaan dicatat.");
}

export async function confirmDigitalResult(form: FormData) {
  const user = await requireUser(["PEMOHON"]);
  const id = field(form, "id", 36);
  try {
    await getPrisma().$transaction(async tx => {
      const app = await tx.application.findFirst({ where: { id, applicantId: user.id, status: "HASIL_TERSEDIA" } });
      if (!app) throw new Error("Hasil tidak tersedia.");
      const delivery = await tx.resultDelivery.findFirst({ where: { document: { applicationId: id, kind: finalDocumentKind(app.route) }, channel: "DIGITAL", receivedAt: null } });
      if (!delivery) throw new Error("Penyerahan digital tidak tersedia.");
      const changed = await tx.resultDelivery.updateMany({ where: { id: delivery.id, receivedAt: null }, data: { receivedAt: new Date(), receivedBy: user.name, confirmedById: user.id } });
      if (!changed.count) throw new Error("Penerimaan sudah dikonfirmasi.");
      await transitionApplication(tx, { id, actorId: user.id, role: user.role, step: "KONFIRMASI_DIGITAL", from: "HASIL_TERSEDIA", note: "Pemohon mengonfirmasi penerimaan hasil digital." });
    });
  } catch (error) { go(id, error instanceof Error ? error.message : "Konfirmasi gagal."); }
  go(id, "Penerimaan hasil digital tercatat. Pengajuan selesai.");
}

export async function recordPhysicalPickup(form: FormData) {
  const user = await requireUser(["ADMIN_JURUSAN"]);
  const id = field(form, "id", 36);
  try {
    const receivedAt = day(field(form, "receivedAt", 10));
    const receivedBy = field(form, "receivedBy", 191);
    if (!receivedBy) throw new Error("Isi nama penerima dokumen fisik.");
    await getPrisma().$transaction(async tx => {
      const app = await tx.application.findFirst({ where: { id, status: "HASIL_TERSEDIA" } });
      if (!app) throw new Error("Hasil tidak tersedia.");
      const delivery = await tx.resultDelivery.findFirst({ where: { document: { applicationId: id, kind: finalDocumentKind(app.route) }, channel: "FISIK", receivedAt: null } });
      if (!delivery) throw new Error("Pengambilan fisik tidak tersedia.");
      if (receivedAt < new Date(delivery.deliveredAt.toISOString().slice(0, 10))) throw new Error("Tanggal pengambilan mendahului tanggal tersedia.");
      const changed = await tx.resultDelivery.updateMany({ where: { id: delivery.id, receivedAt: null }, data: { receivedAt, receivedBy } });
      if (!changed.count) throw new Error("Pengambilan sudah dicatat.");
      await transitionApplication(tx, { id, actorId: user.id, role: user.role, step: "CATAT_AMBIL_FISIK", from: "HASIL_TERSEDIA", note: `Dokumen fisik diambil oleh ${receivedBy}.` });
    });
  } catch (error) { go(id, error instanceof Error ? error.message : "Pencatatan pengambilan gagal."); }
  go(id, "Pengambilan fisik tercatat. Pengajuan selesai.");
}

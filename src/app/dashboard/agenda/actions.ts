"use server";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/access";
import { getPrisma } from "@/lib/prisma";
import { calendarDate, shortText } from "@/lib/admin-params";
import { removePrivate, storePrivate, validateFile } from "@/lib/private-files";

const fail = (path: string, error: unknown): never => redirect(`${path}?error=${encodeURIComponent(error instanceof Error ? error.message : "Pencatatan gagal.")}`);
export async function recordManualAgenda(form: FormData) {
  const user = await requireUser(["ADMIN_JURUSAN"]);
  let stored: Awaited<ReturnType<typeof storePrivate>> | null = null;
  let agendaId = "";
  let requestKey = "";
  try {
    requestKey = shortText(form.get("requestKey"), 36);
    if (!/^[0-9a-f-]{36}$/i.test(requestKey)) throw new Error("Kunci permintaan tidak valid. Muat ulang formulir.");
    const existing = await getPrisma().agendaEntry.findUnique({ where: { requestKey }, select: { id: true } });
    if (existing) { agendaId = existing.id; }
    else {
    const direction = shortText(form.get("direction"), 10);
    if (direction !== "MASUK" && direction !== "KELUAR") throw new Error("Arah surat tidak dikenal.");
    const sender = shortText(form.get("sender"), 191), recipient = shortText(form.get("recipient"), 191);
    const subject = shortText(form.get("subject"), 250), letterNumber = shortText(form.get("letterNumber"), 191);
    const agendaDate = calendarDate(shortText(form.get("agendaDate"), 10));
    const letterDateInput = shortText(form.get("letterDate"), 10);
    const letterDate = letterDateInput ? calendarDate(letterDateInput) : null;
    if (!sender || !recipient || !subject) throw new Error("Isi pengirim, penerima, dan perihal.");
    const file = form.get("file");
    if (!(file instanceof File)) throw new Error("Pilih file surat.");
    const valid = await validateFile(file);
    stored = await storePrivate(valid);
    const result = await getPrisma().$transaction(async tx => {
      const document = await tx.document.create({ data: {
        kind: direction === "MASUK" ? "SURAT_MASUK_EKSTERNAL" : "SURAT_KELUAR_MANUAL",
        title: subject, issuer: sender, officialNumber: letterNumber || null, letterDate,
        versions: { create: { version: 1, originalFileName: valid.name, mimeType: valid.mime, sizeBytes: BigInt(valid.bytes.length), sha256: valid.sha256, storageBucket: stored!.bucket, storageKey: stored!.key, uploadedById: user.id } },
      } });
      return tx.agendaEntry.create({ data: { direction, requestKey, documentId: document.id, documentVersion: 1, letterNumber: letterNumber || null, agendaDate, letterDate, sender, recipient, subject, recordedById: user.id } });
    });
    agendaId = result.id;
    }
  } catch (error) {
    if (stored) await removePrivate(stored.location);
    const existing = requestKey ? await getPrisma().agendaEntry.findUnique({ where: { requestKey }, select: { id: true } }) : null;
    if (existing) agendaId = existing.id;
    else fail("/dashboard/agenda/baru", error);
  }
  redirect(`/dashboard/agenda/${agendaId}`);
}

export async function recordExistingOriginal(form: FormData) {
  const user = await requireUser(["ADMIN_JURUSAN"]);
  let agendaId = "";
  try {
    const documentId = shortText(form.get("documentId"), 36);
    const sender = shortText(form.get("sender"), 191), recipient = shortText(form.get("recipient"), 191);
    const letterNumber = shortText(form.get("letterNumber"), 191);
    const agendaDate = calendarDate(shortText(form.get("agendaDate"), 10));
    const letterDateInput = shortText(form.get("letterDate"), 10);
    const letterDate = letterDateInput ? calendarDate(letterDateInput) : null;
    if (!sender || !recipient) throw new Error("Isi pengirim dan penerima.");
    const result = await getPrisma().$transaction(async tx => {
      const document = await tx.document.findFirst({ where: { id: documentId, kind: "SURAT_PENGAJUAN_ASLI", application: { status: { not: "DRAF" } }, agendaEntries: { none: { direction: "MASUK" } } }, include: { versions: { orderBy: { version: "desc" }, take: 1 }, application: { select: { subject: true } } } });
      if (!document?.versions[0] || !document.application) throw new Error("Surat pengajuan asli tidak tersedia atau sudah diagendakan.");
      return tx.agendaEntry.create({ data: { direction: "MASUK", documentId, documentVersion: document.versions[0].version, letterNumber: letterNumber || null, agendaDate, letterDate, sender, recipient, subject: document.application.subject || document.title, recordedById: user.id } });
    });
    agendaId = result.id;
  } catch (error) { fail("/dashboard/agenda/tautkan", error); }
  redirect(`/dashboard/agenda/${agendaId}`);
}

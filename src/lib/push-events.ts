import "server-only";
import { after } from "next/server";
import type { Prisma } from "@/generated/prisma/client";
import type { ApplicationStatus } from "@/generated/prisma/enums";

const messages: Partial<Record<ApplicationStatus, { role: "ADMIN_JURUSAN" | "KETUA_JURUSAN" | "PEMOHON"; title: string; body: string }>> = {
  DIAJUKAN: { role: "ADMIN_JURUSAN", title: "Pengajuan surat baru", body: "Ada pengajuan yang menunggu verifikasi." },
  PERLU_PERBAIKAN_PEMOHON: { role: "PEMOHON", title: "Pengajuan perlu diperbaiki", body: "Buka pengajuan untuk membaca catatan Admin Jurusan." },
  PEMERIKSAAN_KETUA: { role: "KETUA_JURUSAN", title: "Draf menunggu pemeriksaan", body: "Draf surat siap diperiksa." },
  PERLU_REVISI_DRAF: { role: "ADMIN_JURUSAN", title: "Draf perlu revisi", body: "Ketua Jurusan meminta revisi redaksi surat." },
  MENUNGGU_TANDA_TANGAN: { role: "PEMOHON", title: "Draf surat disetujui", body: "Surat menunggu tanda tangan. Hasil belum tersedia." },
  PENGANTAR_FAKULTAS_SIAP: { role: "ADMIN_JURUSAN", title: "Pengantar siap dikirim", body: "Surat pengantar siap dicatat pengirimannya ke fakultas." },
  DIKIRIM_KE_FAKULTAS: { role: "PEMOHON", title: "Pengantar dikirim ke fakultas", body: "Pengajuan masih diproses; surat akhir belum diterima." },
  PERLU_KELENGKAPAN_FAKULTAS_PEMOHON: { role: "PEMOHON", title: "Fakultas meminta kelengkapan", body: "Buka pengajuan untuk melihat permintaan dan mengunggah berkas." },
  HASIL_FAKULTAS_DITERIMA: { role: "PEMOHON", title: "Hasil fakultas diterima jurusan", body: "Admin Jurusan sedang menyiapkan penyerahan hasil." },
  HASIL_TERSEDIA: { role: "PEMOHON", title: "Hasil surat tersedia", body: "Buka pengajuan untuk mengunduh atau melihat cara pengambilan surat." },
  SELESAI: { role: "PEMOHON", title: "Pengajuan selesai", body: "Penerimaan hasil surat telah tercatat." },
};

export async function enqueueStatusPush(tx: Prisma.TransactionClient, args: { historyId: string; applicationId: string; status: ApplicationStatus }) {
  const message = messages[args.status];
  if (!message) return;
  const recipients = message.role === "PEMOHON"
    ? [await tx.application.findUniqueOrThrow({ where: { id: args.applicationId }, select: { applicantId: true } }).then(row => row.applicantId)]
    : (await tx.user.findMany({ where: { role: message.role, isActive: true }, select: { id: true } })).map(user => user.id);
  if (!recipients.length) return;
  await tx.pushEvent.createMany({ data: recipients.map(userId => ({
    eventKey: `${args.historyId}:${userId}`, userId, applicationId: args.applicationId,
    title: message.title, body: message.body,
  })), skipDuplicates: true });
}

export function schedulePushDispatch() {
  // after() berjalan sesudah respons/commit. Worker terpisah dapat mencoba ulang antrean yang tertunda.
  try { after(async () => { const { dispatchPendingPush } = await import("@/lib/push-dispatch"); await dispatchPendingPush(); }); }
  catch { /* Uji unit atau eksekusi tanpa konteks request: worker akan mengirim nanti. */ }
}

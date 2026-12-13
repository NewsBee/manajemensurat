import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { ApplicationStatus, UserRole } from "@/generated/prisma/enums";
import { enqueueStatusPush, schedulePushDispatch } from "@/lib/push-events";

type Step = "MINTA_PERBAIKAN" | "TOLAK" | "TERIMA" | "KIRIM_ULANG" | "AJUKAN_DRAF" | "MINTA_REVISI_DRAF" | "SETUJUI_DRAF" | "UBAH_DRAF_DISETUJUI" | "CATAT_TANDA_TANGAN" | "KIRIM_FAKULTAS" | "KONFIRMASI_FAKULTAS" | "MINTA_KELENGKAPAN_PEMOHON" | "MINTA_KELENGKAPAN_ADMIN" | "KIRIM_KELENGKAPAN" | "TINDAKLANJUT_KELENGKAPAN" | "CATAT_HASIL_FAKULTAS" | "SERAHKAN_HASIL" | "KONFIRMASI_DIGITAL" | "CATAT_AMBIL_FISIK";
const rules: Record<Step, { role: UserRole; from: ApplicationStatus[]; to: ApplicationStatus | null; visible: boolean; reason: boolean }> = {
  MINTA_PERBAIKAN: { role: "ADMIN_JURUSAN", from: ["DIAJUKAN"], to: "PERLU_PERBAIKAN_PEMOHON", visible: true, reason: true },
  TOLAK: { role: "ADMIN_JURUSAN", from: ["DIAJUKAN"], to: "DITOLAK", visible: true, reason: true },
  TERIMA: { role: "ADMIN_JURUSAN", from: ["DIAJUKAN"], to: "PENYUSUNAN_DRAF", visible: true, reason: false },
  KIRIM_ULANG: { role: "PEMOHON", from: ["PERLU_PERBAIKAN_PEMOHON"], to: "DIAJUKAN", visible: true, reason: false },
  AJUKAN_DRAF: { role: "ADMIN_JURUSAN", from: ["PENYUSUNAN_DRAF", "PERLU_REVISI_DRAF"], to: "PEMERIKSAAN_KETUA", visible: false, reason: false },
  MINTA_REVISI_DRAF: { role: "KETUA_JURUSAN", from: ["PEMERIKSAAN_KETUA"], to: "PERLU_REVISI_DRAF", visible: false, reason: true },
  SETUJUI_DRAF: { role: "KETUA_JURUSAN", from: ["PEMERIKSAAN_KETUA"], to: "MENUNGGU_TANDA_TANGAN", visible: false, reason: false },
  UBAH_DRAF_DISETUJUI: { role: "ADMIN_JURUSAN", from: ["MENUNGGU_TANDA_TANGAN"], to: "PENYUSUNAN_DRAF", visible: false, reason: false },
  CATAT_TANDA_TANGAN: { role: "ADMIN_JURUSAN", from: ["MENUNGGU_TANDA_TANGAN"], to: null, visible: true, reason: false },
  KIRIM_FAKULTAS: { role: "ADMIN_JURUSAN", from: ["PENGANTAR_FAKULTAS_SIAP"], to: "DIKIRIM_KE_FAKULTAS", visible: true, reason: false },
  KONFIRMASI_FAKULTAS: { role: "ADMIN_JURUSAN", from: ["DIKIRIM_KE_FAKULTAS"], to: "DITERIMA_FAKULTAS", visible: true, reason: false },
  MINTA_KELENGKAPAN_PEMOHON: { role: "ADMIN_JURUSAN", from: ["DIKIRIM_KE_FAKULTAS", "DITERIMA_FAKULTAS", "DIPROSES_FAKULTAS"], to: "PERLU_KELENGKAPAN_FAKULTAS_PEMOHON", visible: true, reason: true },
  MINTA_KELENGKAPAN_ADMIN: { role: "ADMIN_JURUSAN", from: ["DIKIRIM_KE_FAKULTAS", "DITERIMA_FAKULTAS", "DIPROSES_FAKULTAS"], to: "PERLU_KELENGKAPAN_FAKULTAS_ADMIN", visible: false, reason: true },
  KIRIM_KELENGKAPAN: { role: "PEMOHON", from: ["PERLU_KELENGKAPAN_FAKULTAS_PEMOHON"], to: "PERLU_KELENGKAPAN_FAKULTAS_ADMIN", visible: true, reason: false },
  TINDAKLANJUT_KELENGKAPAN: { role: "ADMIN_JURUSAN", from: ["PERLU_KELENGKAPAN_FAKULTAS_ADMIN"], to: "DIPROSES_FAKULTAS", visible: true, reason: false },
  CATAT_HASIL_FAKULTAS: { role: "ADMIN_JURUSAN", from: ["DIKIRIM_KE_FAKULTAS", "DITERIMA_FAKULTAS", "DIPROSES_FAKULTAS"], to: "HASIL_FAKULTAS_DITERIMA", visible: true, reason: false },
  SERAHKAN_HASIL: { role: "ADMIN_JURUSAN", from: ["SURAT_JURUSAN_SIAP", "HASIL_FAKULTAS_DITERIMA"], to: "HASIL_TERSEDIA", visible: true, reason: false },
  KONFIRMASI_DIGITAL: { role: "PEMOHON", from: ["HASIL_TERSEDIA"], to: "SELESAI", visible: true, reason: false },
  CATAT_AMBIL_FISIK: { role: "ADMIN_JURUSAN", from: ["HASIL_TERSEDIA"], to: "SELESAI", visible: true, reason: false },
};
export function workflowRule(step: Step, role: UserRole, from: ApplicationStatus, note: string) {
  const rule = rules[step];
  if (role !== rule.role || !rule.from.includes(from)) throw new Error("Tindakan tidak diizinkan pada status ini.");
  if (rule.reason && note.trim().length < 5) throw new Error("Alasan harus spesifik, minimal lima karakter.");
  if (note.length > 2000) throw new Error("Catatan terlalu panjang.");
  return rule;
}
export async function transitionApplication(tx: Prisma.TransactionClient, args: {
  id: string; actorId: string; role: UserRole; step: Step; from: ApplicationStatus; note?: string;
  route?: "JURUSAN" | "FAKULTAS";
}) {
  const rule = workflowRule(args.step, args.role, args.from, args.note ?? "");
  if ((args.step === "TERIMA" || args.step === "CATAT_TANDA_TANGAN") && !args.route) {
    throw new Error("Jalur pemrosesan wajib dipilih.");
  }
  const to = args.step === "CATAT_TANDA_TANGAN" ?
    (args.route === "FAKULTAS" ? "PENGANTAR_FAKULTAS_SIAP" : "SURAT_JURUSAN_SIAP") : rule.to;
  if (!to) throw new Error("Status tujuan tidak ada.");
  const count = await tx.application.updateMany({ where: {
    id: args.id, status: args.from,
    ...(args.role === "PEMOHON" ? { applicantId: args.actorId } : {}),
  }, data: { status: to, ...(args.step === "TERIMA" && args.route ? { route: args.route } : {}) } });
  if (count.count !== 1) throw new Error("Status telah berubah. Muat ulang halaman.");
  const history = await tx.statusHistory.create({ data: {
    applicationId: args.id, actorId: args.actorId, fromStatus: args.from, toStatus: to,
    visibility: rule.visible ? "PEMOHON" : "INTERNAL", note: args.note?.trim() || null,
  } });
  await enqueueStatusPush(tx, { historyId: history.id, applicationId: args.id, status: to });
  schedulePushDispatch();
  return to;
}

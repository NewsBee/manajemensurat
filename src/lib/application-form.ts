import "server-only";
import type { Prisma } from "@/generated/prisma/client";

const codes = ["survei", "tugas", "izin", "narasumber", "keterangan"];
const fields: Record<string, string[]> = {
  survei: ["surveyLocation", "surveyPurpose", "surveyDate"],
  tugas: ["assignee", "activity", "place", "periodStart", "periodEnd"],
  izin: ["permitType", "permitRecipient", "activity", "requestedTime"],
  narasumber: ["speakerMode", "recipientParty", "speakerIdentity", "activity"],
  keterangan: ["describedPerson", "statement", "usagePurpose"],
};
export function parseApplication(form: FormData, code: string, complete: boolean) {
  if (!codes.includes(code)) throw new Error("Jenis surat tidak dikenal.");
  const get = (key: string) => {
    const value = form.get(key);
    if (typeof value !== "string") return "";
    const trimmed = value.trim();
    if (trimmed.length > 500) throw new Error(`${key} terlalu panjang.`);
    return trimmed;
  };
  const subject = get("subject"), destination = get("destination"), purpose = get("purpose");
  const route = get("route");
  if (!["JURUSAN", "FAKULTAS"].includes(route)) throw new Error("Pilih jalur pemrosesan.");
  const data: Record<string, string | string[]> = { purpose };
  for (const key of fields[code]) data[key] = get(key);
  if (code === "survei") {
    const participants = get("participants").split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    if (participants.length > 20) throw new Error("Maksimal 20 peserta per pengajuan.");
    data.participants = participants;
  }
  if (code === "narasumber" && !["UNDANG", "TUGAS_DOSEN"].includes(String(data.speakerMode))) throw new Error("Pilih bentuk permohonan narasumber.");
  if (complete && (!subject || !destination || !purpose || fields[code].some(k => !data[k]))) throw new Error("Lengkapi isian wajib sebelum mengirim.");
  for (const key of ["surveyDate", "periodStart", "periodEnd"]) {
    if (data[key]) {
      const value = String(data[key]);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(`${value}T00:00:00Z`)) || new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) !== value) throw new Error("Tanggal tidak valid.");
    }
  }
  if (data.periodStart && data.periodEnd && data.periodStart > data.periodEnd) throw new Error("Akhir periode harus sesudah awal periode.");
  return { subject, destination, route: route as "JURUSAN" | "FAKULTAS", specificData: data as Prisma.InputJsonValue };
}
export function validateStored(data: { subject: string; destination: string; specificData: unknown; letterType: { code: string } }) {
  const form = new FormData();
  form.set("subject", data.subject); form.set("destination", data.destination);
  form.set("route", "JURUSAN");
  const extra = data.specificData as Record<string, unknown>;
  for (const [key, value] of Object.entries(extra)) form.set(key, Array.isArray(value) ? value.join("\n") : String(value ?? ""));
  parseApplication(form, data.letterType.code, true);
}

"use client";
import { useState } from "react";
import { saveApplication } from "./actions";

type TypeOption = { id: string; code: string; name: string; description: string; requirements: unknown };
const field = (name: string, label: string, value = "", type = "text") => <label key={name} className="grid gap-1 text-sm font-medium">{label}<input className="rounded border p-2 text-base font-normal" name={name} type={type} defaultValue={value} maxLength={500} /></label>;
export function ApplicationForm({ types, initial }: { types: TypeOption[]; initial?: { id: string; letterTypeId: string; subject: string; destination: string; route: string; specificData: unknown } }) {
  const [typeId, setTypeId] = useState(initial?.letterTypeId ?? types[0]?.id ?? "");
  const [mode, setMode] = useState(String((initial?.specificData as Record<string, unknown> | undefined)?.speakerMode ?? "UNDANG"));
  const selected = types.find(t => t.id === typeId);
  const values = (initial?.specificData ?? {}) as Record<string, unknown>;
  const get = (key: string) => String(values[key] ?? "");
  return <form id="form-pengajuan" action={saveApplication} className="mt-6 grid max-w-2xl gap-5 rounded-xl border bg-white p-6">
    {initial && <input type="hidden" name="applicationId" value={initial.id} />}
    <label className="grid gap-1 font-medium">Jenis surat<select name="letterTypeId" value={typeId} onChange={e => setTypeId(e.target.value)} className="rounded border p-2">{types.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
    {selected && <section className="rounded bg-slate-50 p-4"><p>{selected.description}</p><strong className="mt-3 block">Persyaratan</strong>{Array.isArray(selected.requirements) && selected.requirements.length ? <ul className="list-disc pl-5">{selected.requirements.map((item, i) => <li key={i}>{String(item)}</li>)}</ul> : <p>Persyaratan resmi belum ditetapkan.</p>}</section>}
    {field("subject", "Perihal", initial?.subject)}{field("purpose", "Keperluan", get("purpose"))}{field("destination", "Pihak tujuan", initial?.destination)}
    <label className="grid gap-1 font-medium">Jalur pemrosesan<select name="route" defaultValue={initial?.route ?? "JURUSAN"} className="rounded border p-2"><option value="JURUSAN">Jurusan</option><option value="FAKULTAS">Fakultas</option></select></label>
    <fieldset className="grid gap-4 border-t pt-5"><legend className="font-semibold">Data sesuai jenis surat</legend>
      {selected?.code === "survei" && <>{field("surveyLocation", "Instansi atau lokasi tujuan", get("surveyLocation"))}{field("surveyPurpose", "Tujuan survei", get("surveyPurpose"))}{field("surveyDate", "Tanggal survei", get("surveyDate"), "date")}<label className="grid gap-1">Peserta kelompok (satu nama per baris, opsional)<textarea name="participants" defaultValue={Array.isArray(values.participants) ? values.participants.join("\n") : ""} className="rounded border p-2" rows={4} /></label><p className="text-sm text-slate-600">Pengaju tetap akun Anda; daftar peserta adalah orang lain yang ikut survei.</p></>}
      {selected?.code === "tugas" && <>{field("assignee", "Orang yang ditugaskan", get("assignee"))}{field("activity", "Kegiatan", get("activity"))}{field("place", "Tempat", get("place"))}{field("periodStart", "Awal periode", get("periodStart"), "date")}{field("periodEnd", "Akhir periode", get("periodEnd"), "date")}</>}
      {selected?.code === "izin" && <>{field("permitType", "Bentuk izin", get("permitType"))}{field("permitRecipient", "Pihak tujuan izin", get("permitRecipient"))}{field("activity", "Kegiatan", get("activity"))}{field("requestedTime", "Waktu yang dimohon", get("requestedTime"))}</>}
      {selected?.code === "narasumber" && <><label className="grid gap-1">Bentuk permohonan<select name="speakerMode" value={mode} onChange={e => setMode(e.target.value)} className="rounded border p-2"><option value="UNDANG">Mengundang narasumber</option><option value="TUGAS_DOSEN">Menugaskan dosen sebagai narasumber</option></select></label>{field("recipientParty", mode === "UNDANG" ? "Pihak narasumber yang diundang" : "Pihak penyelenggara/tujuan", get("recipientParty"))}{field("speakerIdentity", mode === "UNDANG" ? "Identitas narasumber" : "Identitas dosen yang ditugaskan", get("speakerIdentity"))}{field("activity", "Kegiatan", get("activity"))}</>}
      {selected?.code === "keterangan" && <>{field("describedPerson", "Orang yang diterangkan", get("describedPerson"))}{field("statement", "Hal yang perlu diterangkan", get("statement"))}{field("usagePurpose", "Tujuan penggunaan", get("usagePurpose"))}</>}
    </fieldset>
    <button className="rounded bg-slate-900 p-3 font-semibold text-white">Simpan draf</button>
  </form>;
}

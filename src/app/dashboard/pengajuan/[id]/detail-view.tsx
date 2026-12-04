import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/access";
import { readApplication } from "@/lib/application-access";
import { getPrisma } from "@/lib/prisma";
import { documentKindLabel } from "@/lib/document-policy";
import { statusView } from "@/lib/status-view";
import { ApplicationForm } from "../form";
import { submitApplication, uploadApplicationFile } from "../actions";
import { WorkflowPanel } from "@/app/dashboard/workflow-panel";
import { FacultyPanel } from "@/app/dashboard/faculty-panel";
import { submitFacultyCompleteness } from "@/app/dashboard/faculty-actions";

const publicKinds = ["SURAT_PENGAJUAN_ASLI", "LAMPIRAN_PENDUKUNG", "SURAT_JURUSAN_DITANDATANGANI", "HASIL_AKHIR_FAKULTAS"] as const;
const fieldLabels: Record<string, string> = {
  surveyLocation: "Instansi atau lokasi survei", surveyPurpose: "Tujuan survei", surveyDate: "Tanggal survei", participants: "Peserta kelompok",
  assignee: "Orang yang ditugaskan", activity: "Kegiatan", place: "Tempat", periodStart: "Awal periode", periodEnd: "Akhir periode",
  permitType: "Bentuk izin", permitRecipient: "Pihak tujuan izin", requestedTime: "Waktu yang dimohon",
  speakerMode: "Bentuk permohonan narasumber", recipientParty: "Pihak tujuan", speakerIdentity: "Identitas narasumber atau dosen",
  describedPerson: "Orang yang diterangkan", statement: "Hal yang diterangkan", usagePurpose: "Tujuan penggunaan",
};
const dateTime = (date: Date) => new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(date);
const valueText = (value: unknown) => Array.isArray(value) ? value.join(", ") : String(value ?? "");

function Info({ label, value }: { label: string; value: React.ReactNode }) {
  return <div className="min-w-0 rounded-xl border border-[#e5eee8] bg-[#f8fbf9] px-4 py-3"><dt className="text-xs font-semibold uppercase tracking-[0.08em] text-[#60746d]">{label}</dt><dd className="mt-1.5 break-words text-sm font-medium leading-6 text-[#193b39]">{value}</dd></div>;
}
function Files({ title, files }: { title: string; files: { id: string; originalFileName: string }[] }) {
  return <div className="rounded-xl border border-[#e2ece6] bg-[#f8fbf9] p-4"><h3 className="text-sm font-semibold">{title}</h3>{files.length ? <ul className="mt-3 space-y-2">{files.map(file => <li key={file.id} className="flex items-start gap-3 rounded-lg bg-white px-3 py-2.5 text-sm"><span aria-hidden className="mt-0.5 text-[#28776a]">↳</span><Link className="min-w-0 break-all font-medium text-[#17665d] underline underline-offset-4" href={`/api/dokumen/${file.id}/unduh`}>{file.originalFileName}</Link></li>)}</ul> : <p className="mt-2 text-sm text-slate-500">Belum ada berkas.</p>}</div>;
}

export default async function ApplicationDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ message?: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const application = await readApplication(user, id);
  if (!application || (user.role !== "PEMOHON" && application.status === "DRAF")) notFound();
  const documents = user.role === "PEMOHON" ? application.documents.filter(d => publicKinds.some(kind => kind === d.kind)) : application.documents;
  const data = application.specificData as Record<string, unknown>;
  const editable = user.role === "PEMOHON" && ["DRAF", "PERLU_PERBAIKAN_PEMOHON"].includes(application.status);
  const additionalUpload = user.role === "PEMOHON" && application.status === "PERLU_KELENGKAPAN_FAKULTAS_PEMOHON";
  const current = statusView(application.status);
  const types = editable ? await getPrisma().letterType.findMany({ where: { isActive: true }, select: { id: true, code: true, name: true, description: true, requirements: true } }) : [];
  const message = (await searchParams).message;
  const originalFiles = documents.filter(d => d.kind === "SURAT_PENGAJUAN_ASLI").flatMap(d => d.versions);
  const attachments = documents.filter(d => d.kind === "LAMPIRAN_PENDUKUNG").flatMap(d => d.versions);
  const extraFields = Object.entries(data).filter(([key, value]) => key !== "purpose" && value !== null && value !== "" && !(Array.isArray(value) && !value.length));
  const primaryAction = editable ? { href: "#form-pengajuan", label: application.status === "DRAF" ? "Lanjutkan pengajuan" : "Perbaiki pengajuan" }
    : additionalUpload ? { href: "#kelengkapan-fakultas", label: "Lengkapi permintaan fakultas" }
    : user.role === "PEMOHON" && application.status === "HASIL_TERSEDIA" ? { href: "#penyerahan-hasil", label: "Lihat hasil tersedia" }
    : user.role !== "PEMOHON" ? { href: "#tindakan", label: "Buka tindakan petugas" } : null;

  return <div className="detail-page space-y-6">
    <Link href={user.role === "PEMOHON" ? "/dashboard/pengajuan" : "/dashboard"} className="inline-flex items-center gap-2 text-sm font-semibold text-[#17665d] hover:underline">← Kembali ke {user.role === "PEMOHON" ? "Pengajuan Saya" : "dashboard"}</Link>
    <header className="relative overflow-hidden rounded-[1.6rem] bg-[#123a3b] p-6 text-white shadow-[0_18px_48px_rgba(18,58,59,.16)] sm:p-8">
      <div aria-hidden className="pointer-events-none absolute -right-12 -top-20 size-72 rounded-full border border-white/15" />
      <div aria-hidden className="pointer-events-none absolute -right-1 top-12 size-48 rounded-full border border-white/10" />
      <div className="relative flex flex-wrap items-start justify-between gap-6">
        <div className="max-w-2xl"><p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#bde2d5]">{application.letterType.name} · {application.route === "FAKULTAS" ? "Jalur fakultas" : "Jalur jurusan"}</p><h1 className="mt-3 text-2xl font-bold leading-tight text-white! sm:text-3xl">{application.subject || "Draf pengajuan tanpa perihal"}</h1><p className="mt-3 text-sm leading-6 text-[#dcece8]">{application.status === "DRAF" ? "Lengkapi data dan berkas sebelum mengirim pengajuan." : `Nomor pelacakan: ${application.trackingNumber}`}</p></div>
        {primaryAction && <a href={primaryAction.href} className="inline-flex min-h-11 items-center rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-[#155b52] shadow-sm hover:bg-[#eaf6f0]">{primaryAction.label} →</a>}
      </div>
      <div className="relative mt-7 grid gap-3 border-t border-white/20 pt-5 sm:grid-cols-3"><div><p className="text-xs text-[#bde2d5]">Status saat ini</p><p className="mt-1 font-semibold">{current.where}</p></div><div><p className="text-xs text-[#bde2d5]">Yang menindaklanjuti</p><p className="mt-1 font-semibold">{current.actor}</p></div><div><p className="text-xs text-[#bde2d5]">Langkah pemohon</p><p className="mt-1 font-semibold">{current.action}</p></div></div>
    </header>
    {message && <p role="status" className="rounded-xl border border-[#b9ded0] bg-[#edf8f2] px-4 py-3 text-sm font-medium text-[#185c50]">{message}</p>}
    <nav aria-label="Bagian halaman" className="flex flex-wrap gap-2 text-sm"><a href="#informasi" className="detail-tab">Informasi</a><a href="#berkas" className="detail-tab">Berkas</a><a href="#riwayat" className="detail-tab">Riwayat</a>{(editable || additionalUpload || user.role !== "PEMOHON" || application.status === "HASIL_TERSEDIA") && <a href="#tindakan" className="detail-tab">Tindakan</a>}</nav>

    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_310px]">
      <div className="min-w-0 space-y-6">
        <section id="informasi" className="detail-card scroll-mt-6"><div className="detail-section-heading"><div><p className="detail-eyebrow">01 / Rincian</p><h2>Informasi pengajuan</h2></div><span className="rounded-full bg-[#e7f3ec] px-3 py-1 text-xs font-semibold text-[#216459]">{application.letterType.name}</span></div><dl className="mt-5 grid gap-3 sm:grid-cols-2"><Info label="Pemohon" value={application.applicant.name} /><Info label="Pihak tujuan" value={application.destination || "Belum diisi"} /><Info label="Keperluan" value={valueText(data.purpose) || "Belum diisi"} /><Info label="Jalur pemrosesan" value={application.route === "FAKULTAS" ? "Diteruskan ke fakultas" : "Terbit di jurusan"} />{application.status !== "DRAF" && <div className="sm:col-span-2"><Info label="Nomor pelacakan" value={<span className="break-all font-mono">{application.trackingNumber}</span>} /></div>}</dl>
          {extraFields.length > 0 && <div className="mt-6 border-t border-[#e5eee8] pt-5"><h3 className="text-base font-semibold">Data khusus surat</h3><dl className="mt-3 grid gap-3 sm:grid-cols-2">{extraFields.map(([key, value]) => <Info key={key} label={fieldLabels[key] ?? key} value={valueText(value)} />)}</dl></div>}
        </section>
        <section id="berkas" className="detail-card scroll-mt-6"><div className="detail-section-heading"><div><p className="detail-eyebrow">02 / Dokumen</p><h2>Berkas pengajuan</h2></div><span className="text-xs font-medium text-slate-500">PDF, JPG, PNG</span></div><div className="mt-5 grid gap-3 sm:grid-cols-2"><Files title="Surat pengajuan asli" files={originalFiles} /><Files title="Lampiran pendukung" files={attachments} /></div>{user.role !== "PEMOHON" && <div className="mt-5 border-t border-[#e5eee8] pt-5"><h3 className="text-base font-semibold">Semua berkas terkait</h3><div className="mt-3 grid gap-2">{documents.flatMap(d => d.versions.map(v => <div key={v.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#e5eee8] px-3 py-2.5 text-sm"><span>{documentKindLabel(d.kind)}</span><Link className="break-all font-semibold text-[#17665d] underline" href={`/api/dokumen/${v.id}/unduh`}>{v.originalFileName}</Link></div>))}</div></div>}</section>
        <section id="riwayat" className="detail-card scroll-mt-6"><div className="detail-section-heading"><div><p className="detail-eyebrow">03 / Progres</p><h2>Riwayat pengajuan</h2></div><span className="text-xs text-slate-500">{application.statusHistory.length} peristiwa</span></div><ol className="mt-6 space-y-0">{application.statusHistory.map((event, index) => <li key={event.id} className="relative border-l-2 border-[#d4e7da] pb-6 pl-6 last:border-transparent last:pb-0"><span aria-hidden className={`absolute -left-[7px] top-1 size-3 rounded-full ${index === 0 ? "bg-[#17665d]" : "bg-[#a5cbb5]"}`} /><p className="text-xs font-semibold text-[#58766b]">{dateTime(event.changedAt)}</p><p className="mt-1 font-semibold text-[#193b39]">{statusView(event.toStatus).where}</p>{event.note && <p className="mt-1 text-sm leading-6 text-slate-600">{event.note}</p>}</li>)}</ol></section>
      </div>
      <aside className="min-w-0 space-y-6">
        <section className="detail-card"><p className="detail-eyebrow">Panduan tahap ini</p><h2 className="mt-2 text-lg font-semibold">Apa berikutnya?</h2><p className="mt-3 text-sm leading-6 text-slate-600">{current.action}</p><div className="mt-5 border-t border-[#e5eee8] pt-4 text-sm"><p className="text-xs text-slate-500">Ditangani oleh</p><p className="mt-1 font-semibold">{current.actor}</p></div></section>
        <section className="detail-card"><p className="detail-eyebrow">Persyaratan</p><h2 className="mt-2 text-lg font-semibold">{application.letterType.name}</h2>{Array.isArray(application.letterType.requirements) && application.letterType.requirements.length ? <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-6 text-slate-600">{application.letterType.requirements.map((item, index) => <li key={index}>{String(item)}</li>)}</ul> : <p className="mt-3 text-sm leading-6 text-slate-600">Persyaratan resmi belum ditetapkan.</p>}</section>
      </aside>
    </div>

    <div id="tindakan" className="scroll-mt-6 space-y-6">
      {editable && <><section id="form-pengajuan" className="detail-card scroll-mt-6"><div className="detail-section-heading"><div><p className="detail-eyebrow">Lanjutkan proses</p><h2>{application.status === "DRAF" ? "Edit draf" : "Perbaiki pengajuan"}</h2></div></div>{application.status === "PERLU_PERBAIKAN_PEMOHON" && <p className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">Baca catatan pada riwayat. Nomor pelacakan tetap sama setelah dikirim ulang.</p>}<ApplicationForm types={types} initial={application} /></section><section className="detail-card"><div className="detail-section-heading"><div><p className="detail-eyebrow">Unggah berkas</p><h2>Berkas permohonan</h2></div></div><p className="mt-3 text-sm text-slate-600">PDF, JPG, PNG · maksimal 5 MB per berkas. Berkas sebelumnya tetap tersimpan.</p><div className="mt-5 grid gap-4 md:grid-cols-2">{(["SURAT_PENGAJUAN_ASLI", "LAMPIRAN_PENDUKUNG"] as const).map(kind => <form key={kind} action={uploadApplicationFile} className="grid gap-3 rounded-xl border border-[#dce7e1] bg-[#f8fbf9] p-4"><h3 className="font-semibold">{kind === "SURAT_PENGAJUAN_ASLI" ? "Surat pengajuan asli" : "Lampiran pendukung"}</h3><input type="hidden" name="applicationId" value={id} /><input type="hidden" name="kind" value={kind} /><input required type="file" name="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" /><button className="rounded-xl bg-[#193b39] px-4 py-2.5 font-semibold text-white">Unggah berkas</button></form>)}</div><form action={submitApplication} className="mt-5 rounded-xl border border-[#b7d9ca] bg-[#eaf6ef] p-5"><input type="hidden" name="applicationId" value={id} /><p className="text-sm text-[#315c4e]">Periksa informasi dan berkas sebelum mengirim.</p><button className="mt-3 rounded-xl bg-[#17665d] px-5 py-2.5 font-semibold text-white">{application.status === "DRAF" ? "Kirim pengajuan" : "Kirim ulang perbaikan"}</button></form></section></>}
      {additionalUpload && <section id="kelengkapan-fakultas" className="detail-card scroll-mt-6"><p className="detail-eyebrow">Permintaan fakultas</p><h2 className="mt-2">Lengkapi berkas</h2><p className="mt-3 text-sm text-slate-600">Baca permintaan pada riwayat. Unggah lampiran tambahan ke pengajuan yang sama; PDF/JPG/PNG, maksimal 5 MB.</p><form action={uploadApplicationFile} className="mt-5 grid max-w-xl gap-3"><input type="hidden" name="applicationId" value={id} /><input type="hidden" name="kind" value="LAMPIRAN_PENDUKUNG" /><input required type="file" name="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" /><button className="rounded-xl bg-[#193b39] px-4 py-2.5 text-white">Unggah kelengkapan</button></form><form action={submitFacultyCompleteness} className="mt-4"><input type="hidden" name="id" value={id} /><button className="rounded-xl bg-[#17665d] px-4 py-2.5 text-white">Kirim kelengkapan ke admin</button></form></section>}
      {user.role !== "PEMOHON" && <WorkflowPanel id={id} status={application.status} route={application.route} />}
      {(application.route === "FAKULTAS" || ["SURAT_JURUSAN_SIAP", "HASIL_TERSEDIA", "SELESAI"].includes(application.status)) && <FacultyPanel id={id} status={application.status} route={application.route} />}
    </div>
  </div>;
}

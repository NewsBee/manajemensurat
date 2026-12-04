import Link from "next/link";
import { requireUser } from "@/lib/access";
import { getPrisma } from "@/lib/prisma";
import { getAdminMetrics } from "@/lib/admin-queries";
import { statusView } from "@/lib/status-view";

export default async function Dashboard() {
  const user = await requireUser();
  const db = getPrisma();

  if (user.role === "PEMOHON") {
    const own = await db.application.findMany({
      where: { applicantId: user.id },
      orderBy: { updatedAt: "desc" },
      take: 8,
      select: { id: true, trackingNumber: true, subject: true, status: true },
    });
    const identity = user.applicantType === "MAHASISWA"
      ? `Mahasiswa · NIM ${user.nim} · ${user.studyProgram}`
      : `Dosen · NIP ${user.nip} · ${user.academicUnit}`;
    return (
      <>
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div>
            <p className="text-sm font-semibold text-[#267368]">Halo, {user.name}</p>
            <h1 className="mt-2 text-3xl sm:text-4xl">Dashboard Pemohon</h1>
            <p className="mt-3 text-sm leading-6 text-slate-600">{identity}</p>
          </div>
          <Link href="/dashboard/pengajuan/baru" className="inline-flex rounded-xl bg-[#17665d] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#10544c]">Ajukan surat baru →</Link>
        </div>
        <section className="mt-8 border bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-semibold">Pengajuan terbaru</h2>
            <Link href="/dashboard/pengajuan" className="text-sm font-semibold text-[#17665d] hover:underline">Lihat semua →</Link>
          </div>
          {own.length ? (
            <ul className="mt-5 divide-y divide-[#e6eee9]">
              {own.map(application => (
                <li key={application.id} className="flex flex-wrap items-center justify-between gap-2 py-4 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <Link href={`/dashboard/pengajuan/${application.id}`} className="font-semibold text-[#17665d] hover:underline">{application.subject || "Draf tanpa perihal"}</Link>
                    {application.status !== "DRAF" && <p className="mt-1 break-all text-xs text-slate-500">No. pelacakan: {application.trackingNumber}</p>}
                  </div>
                  <span className="rounded-full bg-[#eaf4ee] px-3 py-1.5 text-xs font-semibold text-[#24594e]">{statusView(application.status).where}</span>
                </li>
              ))}
            </ul>
          ) : <p className="mt-4 rounded-xl bg-[#f4f8f5] p-5 text-sm text-slate-600">Belum ada pengajuan. Mulai dengan tombol “Ajukan surat baru”.</p>}
        </section>
      </>
    );
  }

  if (user.role === "ADMIN_JURUSAN") {
    const { verification, chair, faculty, handoff } = await getAdminMetrics(db);
    const items = await db.application.findMany({
      where: { status: { in: ["DIAJUKAN", "PENYUSUNAN_DRAF", "PERLU_REVISI_DRAF", "MENUNGGU_TANDA_TANGAN", "SURAT_JURUSAN_SIAP", "PENGANTAR_FAKULTAS_SIAP", "DIKIRIM_KE_FAKULTAS", "DITERIMA_FAKULTAS", "DIPROSES_FAKULTAS", "PERLU_KELENGKAPAN_FAKULTAS_ADMIN", "HASIL_FAKULTAS_DITERIMA", "HASIL_TERSEDIA"] } },
      orderBy: { submittedAt: "asc" },
      take: 30,
      select: { id: true, subject: true, status: true, applicant: { select: { name: true } } },
    });
    const cards = [
      ["verification", "Menunggu verifikasi", verification],
      ["chair", "Draf menunggu Ketua Jurusan", chair],
      ["faculty", "Di fakultas, hasil belum diterima", faculty],
      ["handoff", "Hasil siap diserahkan", handoff],
    ] as const;
    return (
      <>
        <p className="text-sm font-semibold text-[#267368]">Ruang kerja staf</p>
        <h1 className="mt-2 text-3xl sm:text-4xl">Dashboard Admin Jurusan</h1>
        <p className="mt-3 text-sm text-slate-600">Pantau pekerjaan aktif dan buka daftar yang perlu ditindaklanjuti.</p>
        <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map(([key, label, count]) => (
            <Link key={key} href={`/dashboard/antrean?jenis=${key}`} className="group rounded-2xl border border-[#dce7e1] bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-[#75aa9b] hover:shadow-md">
              <span className="text-4xl font-bold tracking-tight text-[#17665d]">{count}</span>
              <span className="mt-3 block min-h-10 text-sm font-semibold leading-5 text-[#284747]">{label}</span>
              <span className="mt-4 block text-xs font-semibold text-[#267368] group-hover:underline">Buka daftar →</span>
            </Link>
          ))}
        </div>
        <section className="mt-8 border bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-semibold">Antrean terbaru</h2>
            <Link href="/dashboard/antrean" className="text-sm font-semibold text-[#17665d] hover:underline">Lihat antrean →</Link>
          </div>
          {items.length ? (
            <ul className="mt-4 divide-y divide-[#e6eee9]">
              {items.map(application => (
                <li key={application.id} className="flex flex-wrap items-center justify-between gap-2 py-3.5">
                  <div className="min-w-0">
                    <Link href={`/dashboard/pengajuan/${application.id}`} className="font-semibold text-[#17665d] hover:underline">{application.subject}</Link>
                    <p className="mt-1 text-xs text-slate-500">{application.applicant.name}</p>
                  </div>
                  <span className="rounded-full bg-[#eaf4ee] px-3 py-1.5 text-xs font-semibold text-[#24594e]">{statusView(application.status).where}</span>
                </li>
              ))}
            </ul>
          ) : <p className="mt-4 rounded-xl bg-[#f4f8f5] p-5 text-sm text-slate-600">Belum ada pengajuan aktif dalam antrean.</p>}
        </section>
        <p className="mt-5 text-xs text-slate-500">Angka di atas menghitung pengajuan, bukan jumlah surat. Satu pengajuan fakultas dapat memiliki pengantar keluar dan hasil masuk.</p>
      </>
    );
  }

  const queue = await db.application.findMany({
    where: { status: "PEMERIKSAAN_KETUA" },
    select: { id: true, subject: true },
  });
  return (
    <>
      <p className="text-sm font-semibold text-[#267368]">Ruang pemeriksaan</p>
      <h1 className="mt-2 text-3xl sm:text-4xl">Dashboard Ketua Jurusan</h1>
      <p className="mt-3 text-sm text-slate-600">{queue.length} draf menunggu pemeriksaan Anda.</p>
      <section className="mt-8 border bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold">Antrean pemeriksaan</h2>
          <Link href="/dashboard/pemeriksaan" className="text-sm font-semibold text-[#17665d] hover:underline">Lihat semua →</Link>
        </div>
        {queue.length ? <ul className="mt-4 divide-y divide-[#e6eee9]">{queue.map(application => <li key={application.id} className="py-4"><Link className="font-semibold text-[#17665d] hover:underline" href={`/dashboard/pengajuan/${application.id}`}>{application.subject}</Link></li>)}</ul>
          : <p className="mt-4 rounded-xl bg-[#f4f8f5] p-5 text-sm text-slate-600">Belum ada draf yang menunggu pemeriksaan.</p>}
      </section>
    </>
  );
}

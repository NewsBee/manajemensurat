import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/access";
import { getPrisma } from "@/lib/prisma";
import { documentKindLabel } from "@/lib/document-policy";

const date = (value: Date | null) => value ? new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "Asia/Jakarta" }).format(value) : "Tidak dicatat";

export default async function AgendaDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireUser(["ADMIN_JURUSAN"]);
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = getPrisma();
  const row = await db.agendaEntry.findUnique({ where: { id }, include: {
    document: { include: { application: { select: { id: true, trackingNumber: true, applicant: { select: { name: true } } } } } },
    version: { select: { id: true, originalFileName: true } },
  } });
  if (!row) notFound();
  const related = row.document.application?.id ? await db.document.findMany({ where: { applicationId: row.document.application.id, id: { not: row.documentId } }, orderBy: { createdAt: "asc" }, select: { id: true, kind: true, title: true, versions: { orderBy: { version: "desc" }, take: 1, select: { id: true, originalFileName: true } } } }) : [];
  const fields = [
    ["Nomor agenda", String(row.agendaNumber)], ["Nomor surat", row.letterNumber ?? "Tidak tersedia"],
    ["Pengirim / penerbit", row.sender], ["Penerima / tujuan", row.recipient],
    ["Perihal", row.subject], ["Tanggal agenda", date(row.agendaDate)],
    ["Tanggal surat", date(row.letterDate)], ["Jenis dokumen", documentKindLabel(row.document.kind)],
  ];
  return <div className="detail-page space-y-6">
    <Link href="/dashboard/agenda" className="inline-flex text-sm font-semibold text-[#17665d] hover:underline">← Kembali ke agenda</Link>
    <header className="rounded-[1.6rem] bg-[#123a3b] p-6 text-white shadow-lg sm:p-8"><p className="text-xs font-semibold uppercase tracking-[.18em] text-[#bde2d5]">Agenda {row.direction === "MASUK" ? "surat masuk" : "surat keluar"}</p><h1 className="mt-3 text-2xl font-bold text-white! sm:text-3xl">{row.subject}</h1><p className="mt-3 text-sm text-[#dcece8]">Agenda #{row.agendaNumber} · {date(row.agendaDate)}</p></header>
    <section className="detail-card"><div className="detail-section-heading"><div><p className="detail-eyebrow">Informasi surat</p><h2>Rincian agenda</h2></div></div><dl className="mt-5 grid gap-3 sm:grid-cols-2">{fields.map(([name, value]) => <div key={name} className="rounded-xl border border-[#e5eee8] bg-[#f8fbf9] px-4 py-3"><dt className="text-xs font-semibold uppercase tracking-wide text-[#60746d]">{name}</dt><dd className="mt-1.5 break-words text-sm font-semibold">{value}</dd></div>)}</dl><div className="mt-5 rounded-xl border border-[#b9d9c9] bg-[#edf7f0] p-4"><p className="text-xs font-semibold uppercase tracking-wide text-[#35766b]">File surat</p><Link className="mt-1 inline-block break-all font-semibold text-[#17665d] underline" href={`/api/dokumen/${row.version.id}/unduh`}>{row.version.originalFileName}</Link></div>{row.document.application && <p className="mt-5 text-sm">Pengajuan terkait: <Link className="font-semibold text-[#17665d] underline" href={`/dashboard/pengajuan/${row.document.application.id}`}>{row.document.application.trackingNumber} · {row.document.application.applicant.name}</Link></p>}</section>
    {related.length > 0 && <section className="detail-card"><div className="detail-section-heading"><div><p className="detail-eyebrow">Arsip terkait</p><h2>Dokumen dalam pengajuan ini</h2></div></div><ul className="mt-4 grid gap-3">{related.map(document => <li key={document.id} className="rounded-xl border border-[#e5eee8] bg-[#f8fbf9] p-4"><p className="text-xs font-semibold text-[#35766b]">{documentKindLabel(document.kind)}</p><p className="mt-1 font-medium">{document.title}</p>{document.versions[0] && <Link className="mt-2 inline-block break-all text-sm font-semibold text-[#17665d] underline" href={`/api/dokumen/${document.versions[0].id}/unduh`}>{document.versions[0].originalFileName}</Link>}</li>)}</ul></section>}
  </div>;
}

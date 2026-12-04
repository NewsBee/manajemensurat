import Link from "next/link";
import { requireUser } from "@/lib/access";
import { getPrisma } from "@/lib/prisma";
import { documentKindLabel } from "@/lib/document-policy";
import { archiveWhere } from "@/lib/admin-queries";
import { pageNumber, PAGE_SIZE } from "@/lib/admin-params";
import { Pagination } from "../pagination";

type Search = { q?: string; arah?: string; jenis?: string; from?: string; to?: string; page?: string };
export default async function Archive({ searchParams }: { searchParams: Promise<Search> }) {
  await requireUser(["ADMIN_JURUSAN"]);
  const search = await searchParams;
  const page = pageNumber(search.page);
  const db = getPrisma();
  const types = await db.letterType.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } });
  let where;
  try { where = archiveWhere(search); } catch (error) { return <><h1 className="text-3xl font-semibold">Arsip Digital</h1><p role="alert" className="mt-5 rounded bg-red-50 p-4">{error instanceof Error ? error.message : "Filter tanggal tidak valid."}</p><Link href="/dashboard/arsip" className="mt-4 inline-block text-teal-800 underline">Bersihkan filter</Link></>; }
  const [total, rows] = await Promise.all([
    db.document.count({ where }),
    db.document.findMany({ where, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE, orderBy: { createdAt: "desc" }, include: { versions: { orderBy: { version: "desc" }, take: 1, select: { id: true, originalFileName: true } }, agendaEntries: { take: 1, orderBy: { recordedAt: "desc" }, select: { id: true, agendaNumber: true, direction: true, sender: true, recipient: true } }, application: { select: { id: true, trackingNumber: true, applicant: { select: { name: true } } } } } }),
  ]);
  return <><h1 className="text-3xl font-semibold">Arsip Digital</h1><p className="mt-3">Cari semua dokumen tersimpan. Filter periode memakai tanggal dokumen disimpan; arah surat berlaku untuk dokumen yang masuk agenda.</p><form className="mt-6 grid gap-3 rounded border p-4 sm:grid-cols-3"><label className="grid gap-1 sm:col-span-3">Cari nomor surat, nomor pengajuan, perihal, pemohon, pengirim, atau penerima<input name="q" defaultValue={search.q ?? ""} maxLength={100} className="rounded border p-2" /></label><label className="grid gap-1">Arah surat<select name="arah" defaultValue={search.arah ?? ""} className="rounded border p-2"><option value="">Semua</option><option value="MASUK">Masuk</option><option value="KELUAR">Keluar</option></select></label><label className="grid gap-1">Jenis surat<select name="jenis" defaultValue={search.jenis ?? ""} className="rounded border p-2"><option value="">Semua</option><option value="EKSTERNAL">Tanpa pengajuan</option>{types.map(type => <option key={type.id} value={type.id}>{type.name}</option>)}</select></label><label className="grid gap-1">Tanggal awal<input type="date" name="from" defaultValue={search.from ?? ""} className="rounded border p-2" /></label><label className="grid gap-1">Tanggal akhir<input type="date" name="to" defaultValue={search.to ?? ""} className="rounded border p-2" /></label><button className="rounded bg-slate-900 px-4 py-2 text-white sm:col-span-3">Cari arsip</button></form><ul className="mt-6 space-y-3">{rows.map(row => <li key={row.id} className="rounded border p-4"><p className="font-semibold">{row.title}</p><p>{documentKindLabel(row.kind)} · Nomor surat {row.officialNumber ?? "tidak ada"} · {row.agendaEntries[0] ? `Agenda ${row.agendaEntries[0].agendaNumber} (${row.agendaEntries[0].direction})` : "Belum diagendakan"}</p><p className="text-sm">{row.agendaEntries[0] ? `${row.agendaEntries[0].sender} → ${row.agendaEntries[0].recipient}` : row.issuer ?? "Penerbit belum dicatat"}{row.application && ` · ${row.application.applicant.name} · ${row.application.trackingNumber}`}</p><div className="mt-2 flex flex-wrap gap-4">{row.versions[0] && <Link className="text-teal-800 underline" href={`/api/dokumen/${row.versions[0].id}/unduh`}>Buka file: {row.versions[0].originalFileName}</Link>}{row.agendaEntries[0] && <Link className="text-teal-800 underline" href={`/dashboard/agenda/${row.agendaEntries[0].id}`}>Detail agenda</Link>}{row.application && <Link className="text-teal-800 underline" href={`/dashboard/pengajuan/${row.application.id}`}>Dokumen lain pada pengajuan</Link>}</div></li>)}</ul>{rows.length === 0 && <p className="mt-6">Tidak ada arsip yang cocok.</p>}<Pagination pathname="/dashboard/arsip" search={search} page={page} total={total} size={PAGE_SIZE} /></>;
}

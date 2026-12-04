import Link from "next/link";
import { requireUser } from "@/lib/access";
import { getPrisma } from "@/lib/prisma";
import { agendaWhere } from "@/lib/admin-queries";
import { PAGE_SIZE, pageNumber } from "@/lib/admin-params";
import { Pagination } from "../pagination";

type Search = { arah?: string; q?: string; from?: string; to?: string; page?: string };
export default async function Agenda({ searchParams }: { searchParams: Promise<Search> }) {
  await requireUser(["ADMIN_JURUSAN"]);
  const search = await searchParams;
  const page = pageNumber(search.page);
  let where;
  try { where = agendaWhere(search); } catch (error) { return <><h1 className="text-3xl font-semibold">Agenda surat</h1><p role="alert" className="mt-5 rounded bg-red-50 p-4">{error instanceof Error ? error.message : "Filter tanggal tidak valid."}</p><Link href="/dashboard/agenda" className="mt-4 inline-block text-teal-800 underline">Bersihkan filter</Link></>; }
  const db = getPrisma();
  const [total, rows] = await Promise.all([
    db.agendaEntry.count({ where }),
    db.agendaEntry.findMany({ where, orderBy: { agendaNumber: "desc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE, include: { document: { select: { kind: true, application: { select: { trackingNumber: true } } } } } }),
  ]);
  return <><h1 className="text-3xl font-semibold">Agenda surat</h1><div className="mt-4 flex flex-wrap gap-3"><Link className="rounded bg-teal-800 px-4 py-2 text-white" href="/dashboard/agenda/baru?arah=MASUK">Catat surat masuk eksternal</Link><Link className="rounded bg-slate-900 px-4 py-2 text-white" href="/dashboard/agenda/baru?arah=KELUAR">Catat surat keluar manual</Link><Link className="rounded border px-4 py-2" href="/dashboard/agenda/tautkan">Agendakan surat pengajuan asli</Link></div><form className="mt-6 grid gap-3 rounded border p-4 sm:grid-cols-4"><label className="grid gap-1">Arah<select name="arah" defaultValue={search.arah ?? ""} className="rounded border p-2"><option value="">Semua</option><option value="MASUK">Surat masuk</option><option value="KELUAR">Surat keluar</option></select></label><label className="grid gap-1">Cari surat<input name="q" defaultValue={search.q ?? ""} maxLength={100} className="rounded border p-2" /></label><label className="grid gap-1">Dari<input type="date" name="from" defaultValue={search.from ?? ""} className="rounded border p-2" /></label><label className="grid gap-1">Sampai<input type="date" name="to" defaultValue={search.to ?? ""} className="rounded border p-2" /></label><button className="rounded bg-slate-900 px-4 py-2 text-white sm:col-span-4">Terapkan filter</button></form><div className="mt-6 flex gap-4"><Link className="text-teal-800 underline" href="/dashboard/agenda?arah=MASUK">Agenda masuk</Link><Link className="text-teal-800 underline" href="/dashboard/agenda?arah=KELUAR">Agenda keluar</Link></div><ul className="mt-5 space-y-3">{rows.map(row => <li key={row.id} className="rounded border p-4"><Link className="font-semibold text-teal-800 underline" href={`/dashboard/agenda/${row.id}`}>Agenda {row.agendaNumber} · {row.subject}</Link><p>{row.direction === "MASUK" ? "Masuk" : "Keluar"} · Nomor surat: {row.letterNumber ?? "Tidak ada"} · {new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "Asia/Jakarta" }).format(row.agendaDate)}</p><p className="text-sm text-slate-600">{row.sender} → {row.recipient}{row.document.application && ` · Pengajuan ${row.document.application.trackingNumber}`}</p></li>)}</ul>{!rows.length && <p className="mt-6">Tidak ada surat untuk filter ini.</p>}<Pagination pathname="/dashboard/agenda" search={search} page={page} total={total} size={PAGE_SIZE} /></>;
}

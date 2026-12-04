import Link from "next/link";
import { requireUser } from "@/lib/access";
import { getPrisma } from "@/lib/prisma";
import { statusView } from "@/lib/status-view";
import { PAGE_SIZE, pageNumber } from "@/lib/admin-params";
import { Pagination } from "../pagination";

export default async function Fakultas({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireUser(["ADMIN_JURUSAN"]);
  const search = await searchParams;
  const page = pageNumber(search.page);
  const where = { route: "FAKULTAS" as const, status: { in: ["PENGANTAR_FAKULTAS_SIAP", "DIKIRIM_KE_FAKULTAS", "DITERIMA_FAKULTAS", "DIPROSES_FAKULTAS", "PERLU_KELENGKAPAN_FAKULTAS_PEMOHON", "PERLU_KELENGKAPAN_FAKULTAS_ADMIN", "HASIL_FAKULTAS_DITERIMA", "HASIL_TERSEDIA"] as const } };
  const [total, rows] = await Promise.all([
    getPrisma().application.count({ where: { route: "FAKULTAS", status: { in: [...where.status.in] } } }),
    getPrisma().application.findMany({ where: { route: "FAKULTAS", status: { in: [...where.status.in] } }, orderBy: { updatedAt: "desc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE, select: { id: true, subject: true, status: true, trackingNumber: true } }),
  ]);
  return <><h1 className="text-3xl font-semibold">Komunikasi fakultas</h1><p className="mt-3">Progres dicatat admin berdasarkan informasi yang diterima.</p><ul className="mt-6 space-y-3">{rows.map(row => <li key={row.id} className="rounded border p-4"><Link href={`/dashboard/pengajuan/${row.id}`} className="text-teal-800 underline">{row.subject}</Link><p>{statusView(row.status).where} · {row.trackingNumber}</p></li>)}</ul>{!rows.length && <p className="mt-6">Belum ada pengajuan fakultas aktif.</p>}<Pagination pathname="/dashboard/fakultas" search={search} page={page} total={total} size={PAGE_SIZE} /></>;
}

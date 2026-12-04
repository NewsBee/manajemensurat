import Link from "next/link";
import { requireUser } from "@/lib/access";
import { getPrisma } from "@/lib/prisma";
import { adminMetricWhere } from "@/lib/admin-queries";
import type { AdminMetric } from "@/lib/admin-queries";
import { PAGE_SIZE, pageNumber } from "@/lib/admin-params";
import { Pagination } from "../pagination";
const names: Record<AdminMetric, string> = { verification: "Menunggu verifikasi", chair: "Draf menunggu Ketua Jurusan", faculty: "Hasil fakultas belum diterima", handoff: "Hasil siap diserahkan" };
export default async function AdminQueue({ searchParams }: { searchParams: Promise<{ jenis?: string; page?: string }> }) {
  await requireUser(["ADMIN_JURUSAN"]);
  const search = await searchParams;
  const metric: AdminMetric = search.jenis && Object.hasOwn(adminMetricWhere, search.jenis) ? search.jenis as AdminMetric : "verification";
  const page = pageNumber(search.page);
  const where = adminMetricWhere[metric];
  const [total, rows] = await Promise.all([
    getPrisma().application.count({ where }),
    getPrisma().application.findMany({ where, orderBy: { submittedAt: "asc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE, select: { id: true, trackingNumber: true, subject: true, status: true, applicant: { select: { name: true } } } }),
  ]);
  return <><Link href="/dashboard" className="text-teal-800 underline">Kembali ke dashboard</Link><h1 className="mt-4 text-3xl font-semibold">{names[metric]}</h1><p className="mt-2">{total} pengajuan</p><ul className="mt-6 space-y-3">{rows.map(row => <li key={row.id} className="rounded border p-4"><Link className="font-semibold text-teal-800 underline" href={`/dashboard/pengajuan/${row.id}`}>{row.subject}</Link><p>{row.applicant.name} · {row.trackingNumber} · {row.status.replaceAll("_", " ")}</p></li>)}</ul>{!rows.length && <p className="mt-6">Tidak ada pengajuan pada daftar ini.</p>}<Pagination pathname="/dashboard/antrean" search={search} page={page} total={total} size={PAGE_SIZE} /></>;
}

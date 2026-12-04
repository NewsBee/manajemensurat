import Link from "next/link";
import { requireUser } from "@/lib/access";
import { getPrisma } from "@/lib/prisma";
export default async function Pemeriksaan() { await requireUser(["KETUA_JURUSAN"]); const rows = await getPrisma().application.findMany({ where: { status: "PEMERIKSAAN_KETUA" }, select: { id: true, subject: true } }); return <><h1 className="text-3xl font-semibold">Antrean pemeriksaan</h1><ul className="mt-6">{rows.map(r => <li key={r.id}><Link href={`/dashboard/pengajuan/${r.id}`}>{r.subject}</Link></li>)}</ul></>; }

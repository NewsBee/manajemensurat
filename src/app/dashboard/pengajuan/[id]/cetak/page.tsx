import { notFound } from "next/navigation";
import { requireUser } from "@/lib/access";
import { getPrisma } from "@/lib/prisma";
import { PrintButton } from "./print-button";
export default async function PrintPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser(["ADMIN_JURUSAN"]);
  const { id } = await params;
  const db = getPrisma();
  const app = await db.application.findFirst({ where: { id, status: "MENUNGGU_TANDA_TANGAN" }, include: { letterDrafts: { orderBy: { version: "desc" }, take: 1 } } });
  const draft = app?.letterDrafts[0];
  if (!draft || draft.status !== "DISETUJUI") notFound();
  const config = await db.letterheadConfig.findUnique({ where: { id: 1 } });
  return <div className="print-layout"><p className="print:hidden mb-4">Cetak hanya setelah draf disetujui. Nomor dan tanggal resmi dicatat setelah surat ditandatangani.</p><PrintButton /><article className="a4-sheet mt-4 bg-white text-slate-900"><p className="text-center text-xs font-bold">CONTOH — BUKAN KOP RESMI</p><header className="mt-3 border-b-2 border-slate-900 pb-4 text-center"><strong>{config?.heading ?? "CONTOH — BUKAN KOP RESMI"}</strong><p>{config?.addressLine ?? ""}</p></header><div className="mt-10 space-y-4 text-sm"><p>Kepada: {draft.recipient}</p><p>Perihal: {draft.subject}</p><p className="mt-10 whitespace-pre-wrap leading-7">{draft.body}</p><p className="mt-10 whitespace-pre-wrap">{draft.closing}</p><p className="mt-16">Ruang tanda tangan manual</p></div></article></div>;
}

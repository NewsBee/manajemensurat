import { notFound } from "next/navigation";
import { requireUser } from "@/lib/access";
import { getPrisma } from "@/lib/prisma";
import { LetterEditor } from "./editor";
export default async function LetterPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser(["ADMIN_JURUSAN"]);
  const { id } = await params;
  const db = getPrisma();
  const application = await db.application.findFirst({ where: { id, status: { in: ["PENYUSUNAN_DRAF", "PERLU_REVISI_DRAF", "MENUNGGU_TANDA_TANGAN"] } }, include: { applicant: { select: { name: true } }, letterDrafts: { orderBy: { version: "desc" }, take: 1 } } });
  if (!application) notFound();
  const config = await db.letterheadConfig.findUnique({ where: { id: 1 } });
  const latest = application.letterDrafts[0];
  return <><h1 className="text-3xl font-semibold">Editor surat</h1><p className="mt-3">Pemohon: {application.applicant.name}. Periksa isi sebelum dikirim ke Ketua Jurusan. Menyimpan perubahan setelah persetujuan membuat versi baru yang harus diperiksa ulang.</p><LetterEditor id={id} route={application.route} heading={config?.heading ?? "CONTOH — BUKAN KOP RESMI"} addressLine={config?.addressLine ?? ""} initial={{ recipient: latest?.recipient ?? application.destination, subject: latest?.subject ?? application.subject, body: latest?.body ?? `Berdasarkan pengajuan ${application.applicant.name}, kami menyampaikan ...`, closing: latest?.closing ?? "Demikian surat ini disampaikan.", version: latest?.version }} /></>;
}

import { requireUser } from "@/lib/access";
import { getPrisma } from "@/lib/prisma";
import { ApplicationForm } from "../form";
export default async function NewApplication({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await requireUser(["PEMOHON"]);
  const types = await getPrisma().letterType.findMany({ where: { isActive: true }, select: { id: true, code: true, name: true, description: true, requirements: true }, orderBy: { name: "asc" } });
  return <><h1 className="text-3xl font-semibold">Ajukan Surat</h1><p className="mt-3">Isi data lalu simpan draf. Anda dapat membukanya kembali, melampirkan berkas, memeriksa ringkasan, dan mengirim.</p>{(await searchParams).error && <p role="alert" className="mt-4 text-red-800">Periksa jenis surat dan isian.</p>}<ApplicationForm types={types} /></>;
}

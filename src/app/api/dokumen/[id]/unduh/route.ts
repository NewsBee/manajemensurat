import { currentUser } from "@/lib/access";
import { getPrisma } from "@/lib/prisma";
import { readPrivate } from "@/lib/private-files";
import { NextResponse } from "next/server";
import { applicantDocumentFilter } from "@/lib/document-policy";

export const runtime = "nodejs";
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ pesan: "Sesi berakhir. Silakan masuk kembali." }, { status: 401 });
  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ pesan: "Dokumen tidak ditemukan." }, { status: 404 });
  const file = await getPrisma().documentVersion.findFirst({ where: { id, document: {
    ...(user.role === "PEMOHON" ? applicantDocumentFilter(user.id) : user.role === "ADMIN_JURUSAN" ?
      { OR: [{ applicationId: null }, { application: { status: { not: "DRAF" } } }] } :
      { application: { status: { not: "DRAF" } } }),
  } }, select: { originalFileName: true, mimeType: true, storageBucket: true, storageKey: true } });
  if (!file) return NextResponse.json({ pesan: "Dokumen tidak ditemukan." }, { status: 404 });
  try {
    const bytes = await readPrivate(file.storageBucket, file.storageKey);
    const safeName = file.originalFileName.replace(/[^\x20-\x7e]|["\\/]/g, "_");
    return new NextResponse(bytes, { headers: {
      "Content-Type": file.mimeType,
      "Content-Disposition": `attachment; filename="${safeName}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    } });
  } catch { return NextResponse.json({ pesan: "Berkas tidak tersedia." }, { status: 404 }); }
}

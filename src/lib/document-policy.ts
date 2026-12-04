import type { Prisma } from "@/generated/prisma/client";
import type { DocumentKind, ProcessingRoute } from "@/generated/prisma/enums";

const documentKindNames: Record<DocumentKind, string> = {
  SURAT_PENGAJUAN_ASLI: "Surat pengajuan asli",
  LAMPIRAN_PENDUKUNG: "Lampiran pendukung",
  DRAF: "Draf surat",
  SURAT_JURUSAN_DITANDATANGANI: "Surat jurusan bertanda tangan",
  PENGANTAR_FAKULTAS_DITANDATANGANI: "Pengantar fakultas bertanda tangan",
  HASIL_AKHIR_FAKULTAS: "Surat akhir fakultas",
  BUKTI_PENGIRIMAN_FAKULTAS: "Bukti pengiriman ke fakultas",
  SURAT_MASUK_EKSTERNAL: "Surat masuk eksternal",
  SURAT_KELUAR_MANUAL: "Surat keluar manual",
};

export function documentKindLabel(kind: DocumentKind): string {
  return documentKindNames[kind];
}

export function finalDocumentKind(route: ProcessingRoute): DocumentKind {
  return route === "FAKULTAS" ? "HASIL_AKHIR_FAKULTAS" : "SURAT_JURUSAN_DITANDATANGANI";
}

export function applicantDocumentFilter(userId: string): Prisma.DocumentWhereInput {
  return {
    application: { applicantId: userId },
    OR: [
      { kind: { in: ["SURAT_PENGAJUAN_ASLI", "LAMPIRAN_PENDUKUNG"] } },
      { kind: { in: ["SURAT_JURUSAN_DITANDATANGANI", "HASIL_AKHIR_FAKULTAS"] }, resultDeliveries: { some: { channel: { in: ["DIGITAL", "Portal Pemohon"] } } } },
    ],
  };
}

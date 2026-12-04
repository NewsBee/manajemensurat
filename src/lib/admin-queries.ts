import type { Prisma } from "@/generated/prisma/client";
import { dateBounds } from "@/lib/admin-params";
import { getPrisma } from "@/lib/prisma";

export type AgendaFilters = { arah?: string; q?: string; from?: string; to?: string; jenis?: string };
export function agendaWhere(filters: AgendaFilters): Prisma.AgendaEntryWhereInput {
  const q = filters.q?.trim().slice(0, 100);
  const dates = dateBounds(filters.from, filters.to);
  return {
    ...(filters.arah === "MASUK" || filters.arah === "KELUAR" ? { direction: filters.arah } : {}),
    ...(dates.gte || dates.lte ? { agendaDate: dates } : {}),
    ...(filters.jenis === "EKSTERNAL" ? { document: { applicationId: null } } : filters.jenis ? { document: { application: { letterTypeId: filters.jenis } } } : {}),
    ...(q ? { OR: [
      { letterNumber: { contains: q } }, { subject: { contains: q } },
      { sender: { contains: q } }, { recipient: { contains: q } },
      { document: { officialNumber: { contains: q } } },
      { document: { application: { trackingNumber: { contains: q } } } },
      { document: { application: { applicant: { name: { contains: q } } } } },
    ] } : {}),
  };
}

export function archiveWhere(filters: AgendaFilters): Prisma.DocumentWhereInput {
  const q = filters.q?.trim().slice(0, 100);
  const dates = dateBounds(filters.from, filters.to);
  const createdAt = dates.gte || dates.lte ? { gte: dates.gte, lt: dates.lte ? new Date(dates.lte.getTime() + 86400000) : undefined } : undefined;
  return {
    versions: { some: {} },
    ...(createdAt ? { createdAt } : {}),
    ...(filters.arah === "MASUK" || filters.arah === "KELUAR" ? { agendaEntries: { some: { direction: filters.arah } } } : {}),
    ...(filters.jenis === "EKSTERNAL" ? { applicationId: null } : filters.jenis ? { application: { letterTypeId: filters.jenis } } : {}),
    ...(q ? { OR: [
      { officialNumber: { contains: q } }, { title: { contains: q } }, { issuer: { contains: q } },
      { agendaEntries: { some: { letterNumber: { contains: q } } } },
      { agendaEntries: { some: { subject: { contains: q } } } },
      { agendaEntries: { some: { sender: { contains: q } } } },
      { agendaEntries: { some: { recipient: { contains: q } } } },
      { application: { trackingNumber: { contains: q } } },
      { application: { applicant: { name: { contains: q } } } },
    ] } : {}),
  };
}

export const adminMetricWhere = {
  verification: { status: "DIAJUKAN" },
  chair: { status: "PEMERIKSAAN_KETUA" },
  faculty: { route: "FAKULTAS", status: { in: ["DIKIRIM_KE_FAKULTAS", "DITERIMA_FAKULTAS", "DIPROSES_FAKULTAS", "PERLU_KELENGKAPAN_FAKULTAS_PEMOHON", "PERLU_KELENGKAPAN_FAKULTAS_ADMIN"] } },
  handoff: { status: { in: ["SURAT_JURUSAN_SIAP", "HASIL_FAKULTAS_DITERIMA"] } },
} satisfies Record<string, Prisma.ApplicationWhereInput>;
export type AdminMetric = keyof typeof adminMetricWhere;
export async function getAdminMetrics(db = getPrisma()) {
  const [verification, chair, faculty, handoff] = await Promise.all([
    db.application.count({ where: adminMetricWhere.verification }),
    db.application.count({ where: adminMetricWhere.chair }),
    db.application.count({ where: adminMetricWhere.faculty }),
    db.application.count({ where: adminMetricWhere.handoff }),
  ]);
  return { verification, chair, faculty, handoff };
}

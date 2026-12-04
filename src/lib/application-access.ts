import "server-only";
import { getPrisma } from "@/lib/prisma";
import type { UserRole } from "@/generated/prisma/enums";
import { applicantDocumentFilter } from "@/lib/document-policy";

export function applicationScope(user: { id: string; role: UserRole }, id: string) {
  return { id, ...(user.role === "PEMOHON" ? { applicantId: user.id } : { status: { not: "DRAF" as const } }) };
}

export async function readApplication(user: { id: string; role: UserRole }, id: string) {
  return getPrisma().application.findFirst({ where: applicationScope(user, id), include: {
    applicant: { select: { name: true } },
    letterType: { select: { name: true, code: true, requirements: true } },
    documents: { where: user.role === "PEMOHON" ? applicantDocumentFilter(user.id) : {}, select: { id: true, title: true, kind: true, versions: { select: { id: true, originalFileName: true, version: true } } } },
    statusHistory: { where: user.role === "PEMOHON" ? { visibility: "PEMOHON" } : {}, orderBy: { changedAt: "desc" }, select: { id: true, toStatus: true, note: true, changedAt: true } },
  } });
}

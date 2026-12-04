import "server-only";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getPrisma } from "@/lib/prisma";
import type { UserRole } from "@/generated/prisma/enums";
import { hasRole } from "@/lib/roles";

export async function currentUser() {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return null;
  return getPrisma().user.findFirst({ where: { id, isActive: true }, select: {
    id: true, name: true, email: true, role: true, applicantType: true,
    nim: true, nip: true, studyProgram: true, academicUnit: true,
  } });
}

export async function requireUser(roles?: UserRole[]) {
  const user = await currentUser();
  if (!user) redirect("/login?expired=1");
  if (roles && !hasRole(user.role, roles)) redirect("/akses-ditolak");
  return user;
}

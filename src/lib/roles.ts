import type { UserRole } from "@/generated/prisma/enums";

export function hasRole(role: UserRole, allowed: readonly UserRole[]) {
  return allowed.includes(role);
}

import "server-only";
import { getPrisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/password";

export async function authenticateCredentials(email: string, password: string) {
  if (!email || !password) return null;
  const user = await getPrisma().user.findUnique({ where: { email: email.trim().toLowerCase() } });
  if (!user?.isActive || !user.passwordHash || !verifyPassword(password, user.passwordHash)) return null;
  return { id: user.id, name: user.name, email: user.email };
}

"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/access";
import { getPrisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { parseNewUser } from "@/lib/new-user";

export async function createUser(form: FormData) {
  await requireUser(["ADMIN_JURUSAN"]);
  const parsed = parseNewUser(form);
  if (!parsed.data) redirect(`/dashboard/pengguna?error=${parsed.error}`);

  const { password, ...account } = parsed.data;
  try {
    await getPrisma().user.create({ data: { ...account, passwordHash: hashPassword(password), isActive: true } });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      redirect("/dashboard/pengguna?error=duplicate");
    }
    redirect("/dashboard/pengguna?error=save");
  }
  revalidatePath("/dashboard/pengguna");
  redirect("/dashboard/pengguna?created=1");
}

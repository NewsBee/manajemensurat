"use server";
import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { signIn, signOut } from "@/auth";
import { cookies } from "next/headers";
import { currentUser } from "@/lib/access";
import { getPrisma } from "@/lib/prisma";

export async function login(form: FormData) {
  try {
    await signIn("credentials", {
      email: String(form.get("email") ?? ""), password: String(form.get("password") ?? ""),
      redirectTo: "/dashboard",
    });
  } catch (error) {
    if (error instanceof AuthError) redirect("/login?error=1");
    throw error;
  }
}
export async function loginWithGoogle() {
  try {
    await signIn("google", { redirectTo: "/dashboard" });
  } catch (error) {
    if (error instanceof AuthError) redirect("/login?error=google");
    throw error;
  }
}
export async function logout() {
  const user = await currentUser();
  const fid = (await cookies()).get("push_fid")?.value;
  if (user && fid) await getPrisma().pushDevice.updateMany({ where: { userId: user.id, fid }, data: { isActive: false } });
  (await cookies()).delete("push_fid");
  await signOut({ redirectTo: "/login?loggedout=1" });
}

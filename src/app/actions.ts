"use server";
import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { signIn, signOut } from "@/auth";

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
export async function logout() { await signOut({ redirectTo: "/login?loggedout=1" }); }

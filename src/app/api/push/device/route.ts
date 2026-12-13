import { cookies } from "next/headers";
import { currentUser } from "@/lib/access";
import { getPrisma } from "@/lib/prisma";

export const runtime = "nodejs";
const validFid = (value: unknown): value is string => typeof value === "string" && /^[A-Za-z0-9_-]{15,255}$/.test(value);
const cookieName = "push_fid";

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Sesi berakhir." }, { status: 401 });
  if (request.headers.get("origin") !== new URL(request.url).origin) return Response.json({ error: "Asal permintaan tidak valid." }, { status: 403 });
  let fid: unknown;
  try { fid = (await request.json()).fid; } catch { return Response.json({ error: "Data tidak valid." }, { status: 400 }); }
  if (!validFid(fid)) return Response.json({ error: "ID perangkat tidak valid." }, { status: 400 });
  await getPrisma().pushDevice.upsert({ where: { fid }, create: { fid, userId: user.id }, update: { userId: user.id, isActive: true } });
  (await cookies()).set(cookieName, fid, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 90 });
  return Response.json({ ok: true });
}

export async function DELETE(request: Request) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Sesi berakhir." }, { status: 401 });
  if (request.headers.get("origin") !== new URL(request.url).origin) return Response.json({ error: "Asal permintaan tidak valid." }, { status: 403 });
  const fid = (await cookies()).get(cookieName)?.value;
  if (fid && validFid(fid)) await getPrisma().pushDevice.updateMany({ where: { userId: user.id, fid }, data: { isActive: false } });
  (await cookies()).delete(cookieName);
  return Response.json({ ok: true });
}

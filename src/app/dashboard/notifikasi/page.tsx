import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/access";
import { getPrisma } from "@/lib/prisma";

async function markRead(form: FormData) {
  "use server";
  const user = await requireUser(["PEMOHON"]);
  const id = String(form.get("id") ?? "");
  await getPrisma().notification.updateMany({
    where: { id, userId: user.id, readAt: null },
    data: { readAt: new Date() },
  });
  revalidatePath("/dashboard", "layout");
  redirect("/dashboard/notifikasi");
}

async function openNotification(form: FormData) {
  "use server";
  const user = await requireUser(["PEMOHON"]);
  const id = String(form.get("id") ?? "");
  const db = getPrisma();
  const notification = await db.notification.findFirst({
    where: { id, userId: user.id },
    select: { applicationId: true },
  });
  if (!notification) notFound();
  await db.notification.updateMany({
    where: { id, userId: user.id, readAt: null },
    data: { readAt: new Date() },
  });
  revalidatePath("/dashboard", "layout");
  redirect(`/dashboard/pengajuan/${notification.applicationId}`);
}

export default async function Notifications() {
  const user = await requireUser(["PEMOHON"]);
  const db = getPrisma();
  const [items, unread] = await Promise.all([
    db.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    db.notification.count({ where: { userId: user.id, readAt: null } }),
  ]);

  return (
    <>
      <h1 className="text-3xl font-semibold">Notifikasi</h1>
      <p className="mt-3 text-slate-600">
        {unread ? `${unread} notifikasi belum dibaca.` : "Semua notifikasi terbaru sudah dibaca."}
        {" "}Buka notifikasi untuk melihat pengajuan terkait.
      </p>
      <ul className="mt-6 space-y-3">
        {items.map(item => (
          <li key={item.id} className={`rounded border p-4 ${item.readAt ? "bg-white" : "bg-amber-50"}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${item.readAt ? "bg-slate-100 text-slate-600" : "bg-amber-200 text-amber-950"}`}>
                {item.readAt ? "Sudah dibaca" : "Belum dibaca"}
              </span>
              <time dateTime={item.createdAt.toISOString()} className="text-xs text-slate-500">
                {new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(item.createdAt)}
              </time>
            </div>
            <p className="mt-3 text-sm leading-6 text-[#284747]">{item.message}</p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <form action={openNotification}>
                <input type="hidden" name="id" value={item.id} />
                <button className="rounded-lg bg-[#17665d] px-4 py-2 text-sm font-semibold text-white">Buka pengajuan →</button>
              </form>
              {!item.readAt && <form action={markRead}>
                <input type="hidden" name="id" value={item.id} />
                <button className="px-2 text-sm font-semibold text-[#17665d] underline">Tandai sudah dibaca</button>
              </form>}
            </div>
          </li>
        ))}
      </ul>
      {items.length === 0 && <p className="mt-6">Belum ada notifikasi.</p>}
    </>
  );
}

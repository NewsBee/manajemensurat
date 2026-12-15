import "server-only";
import { applicationDefault, getApps, initializeApp } from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";
import { getPrisma } from "@/lib/prisma";

const origin = process.env.APP_BASE_URL;
function firebaseReady() {
  if (!process.env.FIREBASE_PROJECT_ID || !process.env.GOOGLE_APPLICATION_CREDENTIALS || !origin) return false;
  try {
    const url = new URL(origin);
    return url.protocol === "https:" || (url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname));
  } catch {
    return false;
  }
}

export async function dispatchPendingPush() {
  if (!firebaseReady()) return { sent: 0, pendingConfiguration: true };
  const db = getPrisma();
  const now = new Date();
  const events = await db.pushEvent.findMany({ where: { sentAt: null, nextAttemptAt: { lte: now }, attempts: { lt: 8 } }, orderBy: { createdAt: "asc" }, take: 30 });
  if (!events.length) return { sent: 0, pendingConfiguration: false };
  if (!getApps().length) initializeApp({ credential: applicationDefault(), projectId: process.env.FIREBASE_PROJECT_ID });
  let sent = 0;
  for (const event of events) {
    const claim = await db.pushEvent.updateMany({ where: { id: event.id, sentAt: null, nextAttemptAt: { lte: now }, attempts: event.attempts }, data: { attempts: { increment: 1 }, nextAttemptAt: new Date(Date.now() + 60_000) } });
    if (!claim.count) continue;
    try {
      const devices = await db.pushDevice.findMany({ where: { userId: event.userId, isActive: true }, select: { id: true, fid: true } });
      if (!devices.length) {
        // Pengguna mungkin baru mengaktifkan notifikasi setelah status berubah.
        // Tunda tanpa menghabiskan jatah percobaan pengiriman.
        await db.pushEvent.update({ where: { id: event.id }, data: { attempts: { decrement: 1 }, nextAttemptAt: new Date(Date.now() + 60_000) } });
        continue;
      }
      const link = new URL(`/dashboard/pengajuan/${event.applicationId}`, origin).href;
      const response = await getMessaging().sendEachForMulticast({
        fids: devices.map(device => device.fid),
        notification: { title: event.title, body: event.body },
        data: { url: link },
        // FCM hanya menerima tautan HTTPS dalam fcmOptions.link.
        // Pada localhost, service worker membuka data.url saat notifikasi diklik.
        ...(link.startsWith("https://") ? { webpush: { fcmOptions: { link } } } : {}),
      });
      for (let i = 0; i < response.responses.length; i++) {
        const code = response.responses[i].error?.code;
        if (code === "messaging/registration-token-not-registered" || code === "messaging/invalid-registration-token") {
          await db.pushDevice.update({ where: { id: devices[i].id }, data: { isActive: false } });
        }
      }
      if (response.failureCount && response.successCount === 0) {
        const code = response.responses.find(item => item.error)?.error?.code ?? "unknown";
        throw new Error(`Semua pengiriman FCM gagal (${code}).`);
      }
      await db.pushEvent.update({ where: { id: event.id }, data: { sentAt: new Date() } });
      sent++;
    } catch (error) {
      console.error("Pengiriman push gagal:", error instanceof Error ? error.message : "kesalahan tidak dikenal");
      await db.pushEvent.update({ where: { id: event.id }, data: { nextAttemptAt: new Date(Date.now() + Math.min(3600_000, 60_000 * 2 ** event.attempts)) } });
    }
  }
  return { sent, pendingConfiguration: false };
}

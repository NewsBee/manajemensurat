"use client";

import { useEffect, useState } from "react";
import { getApps, initializeApp } from "firebase/app";
import { getMessaging, isSupported, onMessage, onRegistered, onUnregistered, register } from "firebase/messaging";
import { useRouter } from "next/navigation";

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
};
const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;

export function PushSetup() {
  const [state, setState] = useState<"ready" | "busy" | "active" | "unsupported">("ready");
  const [message, setMessage] = useState("");
  const router = useRouter();
  const configured = Object.values(config).every(Boolean) && Boolean(vapidKey);

  useEffect(() => {
    if (!configured || typeof window === "undefined" || !("Notification" in window) || Notification.permission !== "granted") return;
    void enable(false);
    // Registrasi ulang saat sesi pengguna berubah atau halaman dibuka kembali.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [configured]);

  async function enable(askPermission: boolean) {
    if (!configured || !vapidKey || !("Notification" in window) || !("serviceWorker" in navigator)) { setState("unsupported"); return; }
    setState("busy");
    if (askPermission && await Notification.requestPermission() !== "granted") { setState("ready"); setMessage("Izin notifikasi belum diberikan di browser."); return; }
    if (!(await isSupported())) { setState("unsupported"); return; }
    try {
      const app = getApps()[0] ?? initializeApp(config as { apiKey: string; authDomain: string; projectId: string; appId: string; messagingSenderId: string });
      const messaging = getMessaging(app);
      const worker = await navigator.serviceWorker.register("/firebase-messaging-sw.js");
      onRegistered(messaging, async fid => {
        const response = await fetch("/api/push/device", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fid }) });
        if (!response.ok) { setState("ready"); setMessage("Perangkat belum tersimpan. Coba lagi."); return; }
        setState("active"); setMessage("Notifikasi browser aktif.");
      });
      onUnregistered(messaging, () => { void fetch("/api/push/device", { method: "DELETE" }); });
      onMessage(messaging, payload => {
        if (Notification.permission === "granted") {
          const target = new URL(payload.data?.url || "/dashboard", window.location.origin);
          if (target.origin === window.location.origin && target.pathname.startsWith("/dashboard/")) {
            void navigator.serviceWorker.ready.then(registration => registration.showNotification(payload.notification?.title || "Pembaruan surat", {
              body: payload.notification?.body || "Ada pembaruan pengajuan surat.", icon: "/untan-logo.png", data: { url: target.href },
            }));
          }
        }
        router.refresh();
      });
      await register(messaging, { vapidKey, serviceWorkerRegistration: worker });
    } catch { setState("ready"); setMessage("Notifikasi gagal diaktifkan. Periksa izin browser dan konfigurasi Firebase."); }
  }

  if (!configured) return null;
  return <div className="px-4 pb-4 text-xs text-teal-50/80"><button type="button" disabled={state === "busy" || state === "active"} onClick={() => void enable(true)} className="w-full rounded-lg border border-white/25 px-3 py-2 text-left font-semibold hover:bg-white/10 disabled:opacity-70">{state === "active" ? "Notifikasi browser aktif" : state === "busy" ? "Mengaktifkan notifikasi…" : "Aktifkan notifikasi browser"}</button>{message && <p role="status" className="mt-2 leading-5">{message}</p>}{state === "unsupported" && <p>Browser ini tidak mendukung push.</p>}</div>;
}

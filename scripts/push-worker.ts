import "dotenv/config";
import { dispatchPendingPush } from "../src/lib/push-dispatch";

async function run() {
  try {
    const result = await dispatchPendingPush();
    if (result.sent) console.log(`Push terkirim: ${result.sent}`);
    if (result.pendingConfiguration) console.log("FCM belum dikonfigurasi; antrean tetap tersimpan.");
  } catch (error) { console.error("Worker push gagal:", error instanceof Error ? error.message : "kesalahan tidak dikenal"); }
}

await run();
setInterval(() => { void run(); }, 60_000);

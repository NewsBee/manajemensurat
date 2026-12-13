import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import type { Prisma } from "../src/generated/prisma/client";
import { enqueueStatusPush } from "../src/lib/push-events";
import { dispatchPendingPush } from "../src/lib/push-dispatch";

function fakeTx() {
  const created: Array<{ eventKey: string; userId: string; applicationId: string; title: string }> = [];
  const tx = {
    user: { findMany: async ({ where }: { where: { role: string } }) => where.role === "ADMIN_JURUSAN" ? [{ id: "admin-1" }, { id: "admin-2" }] : [{ id: "ketua-1" }] },
    application: { findUniqueOrThrow: async () => ({ applicantId: "pemohon-1" }) },
    pushEvent: { createMany: async ({ data, skipDuplicates }: { data: typeof created; skipDuplicates: boolean }) => { assert.equal(skipDuplicates, true); created.push(...data); return { count: data.length }; } },
  } as unknown as Prisma.TransactionClient;
  return { tx, created };
}

test("pengajuan baru mengantrekan push untuk admin; draf untuk ketua", async () => {
  const { tx, created } = fakeTx();
  await enqueueStatusPush(tx, { historyId: "h1", applicationId: "app-1", status: "DIAJUKAN" });
  await enqueueStatusPush(tx, { historyId: "h2", applicationId: "app-1", status: "PEMERIKSAAN_KETUA" });
  assert.deepEqual(created.map(row => row.userId), ["admin-1", "admin-2", "ketua-1"]);
  assert.equal(created[0].eventKey, "h1:admin-1");
});

test("perbaikan dan hasil tersedia ditujukan ke pemohon", async () => {
  const { tx, created } = fakeTx();
  await enqueueStatusPush(tx, { historyId: "h3", applicationId: "app-1", status: "PERLU_PERBAIKAN_PEMOHON" });
  await enqueueStatusPush(tx, { historyId: "h4", applicationId: "app-1", status: "HASIL_TERSEDIA" });
  assert.deepEqual(created.map(row => row.userId), ["pemohon-1", "pemohon-1"]);
  assert.ok(created[1].title.includes("tersedia"));
});

test("tanpa kredensial Firebase, pengiriman tetap tertunda", async () => {
  const result = await dispatchPendingPush();
  assert.equal(result.pendingConfiguration, true);
  assert.equal(result.sent, 0);
});

test("klik notifikasi browser membuka detail pengajuan pada origin yang sama", async () => {
  const listeners = new Map<string, (event: Record<string, unknown>) => void>();
  let opened = "";
  const worker = {
    location: { origin: "https://surat.example.test" },
    addEventListener: (name: string, handler: (event: Record<string, unknown>) => void) => listeners.set(name, handler),
    registration: { showNotification: async () => undefined },
    clients: { matchAll: async () => [], openWindow: async (url: string) => { opened = url; } },
  };
  runInNewContext(readFileSync("public/firebase-messaging-sw.js", "utf8"), { self: worker, URL });
  const click = listeners.get("notificationclick");
  assert.ok(click);
  let pending: Promise<unknown> = Promise.resolve();
  click({ notification: { data: { url: "https://surat.example.test/dashboard/pengajuan/abc" }, close: () => undefined }, waitUntil: (work: Promise<unknown>) => { pending = work; } });
  await pending;
  assert.equal(opened, "https://surat.example.test/dashboard/pengajuan/abc");
  opened = "";
  click({ notification: { data: { url: "https://evil.example.test/dashboard/pengajuan/abc" }, close: () => undefined }, waitUntil: (work: Promise<unknown>) => { pending = work; } });
  await pending;
  assert.equal(opened, "");
});

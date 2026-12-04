import assert from "node:assert/strict";
import test from "node:test";
import type { PrismaClient } from "../src/generated/prisma/client";
import { getAdminMetrics, agendaWhere, archiveWhere } from "../src/lib/admin-queries";
import { getReport, reportPeriod } from "../src/lib/reporting";

type App = { status: string; route: string; letterTypeId: string; submittedAt: Date };
type Agenda = { direction: string; agendaDate: Date; documentId: string };
const day = (value: string) => new Date(`${value}T00:00:00.000Z`);
function mockDb(apps: App[], agenda: Agenda[]) {
  return {
    application: {
      count: async ({ where }: { where: { status?: string | { in: string[] }; route?: string } }) => apps.filter(app => (!where.route || app.route === where.route) && (!where.status || (typeof where.status === "string" ? app.status === where.status : where.status.in.includes(app.status)))).length,
      groupBy: async ({ where }: { where: { submittedAt: { gte: Date; lt: Date } } }) => {
        const counts = new Map<string, number>();
        for (const app of apps.filter(row => row.submittedAt >= where.submittedAt.gte && row.submittedAt < where.submittedAt.lt)) counts.set(app.letterTypeId, (counts.get(app.letterTypeId) ?? 0) + 1);
        return [...counts].map(([letterTypeId, count]) => ({ letterTypeId, _count: { id: count } }));
      },
    },
    agendaEntry: { count: async ({ where }: { where: { direction: string; agendaDate: { gte: Date; lte: Date } } }) => agenda.filter(row => row.direction === where.direction && row.agendaDate >= where.agendaDate.gte && row.agendaDate <= where.agendaDate.lte).length },
    letterType: { findMany: async () => [{ id: "SURVEI", name: "Surat survei" }] },
  } as unknown as PrismaClient;
}

test("tiga kasus: pengajuan jurusan, fakultas, dan surat eksternal dihitung terpisah", async () => {
  const applications: App[] = [
    { status: "SURAT_JURUSAN_SIAP", route: "JURUSAN", letterTypeId: "SURVEI", submittedAt: day("2026-12-02") },
    { status: "DIKIRIM_KE_FAKULTAS", route: "FAKULTAS", letterTypeId: "SURVEI", submittedAt: day("2026-12-03") },
  ];
  const agenda: Agenda[] = [
    { direction: "KELUAR", agendaDate: day("2026-12-04"), documentId: "jurusan-final" },
    { direction: "KELUAR", agendaDate: day("2026-12-05"), documentId: "pengantar-fakultas" },
    { direction: "MASUK", agendaDate: day("2026-12-06"), documentId: "undangan-eksternal" },
  ];
  const period = reportPeriod({ from: "2026-12-01", to: "2026-12-31" });
  const before = mockDb(applications, agenda);
  assert.deepEqual(await getAdminMetrics(before), { verification: 0, chair: 0, faculty: 1, handoff: 1 });
  assert.equal(await before.agendaEntry.count({ where: agendaWhere({ arah: "MASUK", from: period.from, to: period.to }) }), 1);
  assert.equal(await before.agendaEntry.count({ where: agendaWhere({ arah: "KELUAR", from: period.from, to: period.to }) }), 2);
  assert.deepEqual(await getReport(period, before), { incoming: 1, outgoing: 2, applications: 2, byType: [{ id: "SURVEI", name: "Surat survei", count: 2 }] });
  applications[1].status = "HASIL_FAKULTAS_DITERIMA";
  agenda.push({ direction: "MASUK", agendaDate: day("2026-12-10"), documentId: "hasil-fakultas" });
  const after = mockDb(applications, agenda);
  assert.deepEqual(await getAdminMetrics(after), { verification: 0, chair: 0, faculty: 0, handoff: 2 });
  assert.equal(await after.agendaEntry.count({ where: agendaWhere({ arah: "MASUK", from: period.from, to: period.to }) }), 2);
  assert.deepEqual(await getReport(period, after), { incoming: 2, outgoing: 2, applications: 2, byType: [{ id: "SURVEI", name: "Surat survei", count: 2 }] });
  assert.deepEqual(agenda.map(row => row.documentId), ["jurusan-final", "pengantar-fakultas", "undangan-eksternal", "hasil-fakultas"]);
});

test("filter arsip menyertakan nomor pengajuan, pemohon, pengirim, dan penerima", () => {
  const where = archiveWhere({ q: "Arsitektur", arah: "MASUK", from: "2026-12-01", to: "2026-12-31" });
  const serialized = JSON.stringify(where);
  assert.ok(serialized.includes('"direction":"MASUK"'));
  for (const field of ["trackingNumber", "applicant", "sender", "recipient", "letterNumber", "title"]) assert.ok(serialized.includes(field), field);
});

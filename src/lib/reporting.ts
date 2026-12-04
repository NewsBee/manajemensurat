import "server-only";
import { getPrisma } from "@/lib/prisma";
import { calendarDate } from "@/lib/admin-params";

export function reportPeriod(query: { month?: string; from?: string; to?: string }) {
  let from = query.from, to = query.to;
  if (!from && !to) {
    let month = query.month;
    if (!month || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
      const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit" }).formatToParts(new Date());
      month = `${parts.find(part => part.type === "year")?.value}-${parts.find(part => part.type === "month")?.value}`;
    }
    const [year, value] = month.split("-").map(Number);
    from = `${year}-${String(value).padStart(2, "0")}-01`;
    to = new Date(Date.UTC(year, value, 0)).toISOString().slice(0, 10);
  }
  if (!from || !to) throw new Error("Isi tanggal awal dan akhir.");
  const start = calendarDate(from), end = calendarDate(to);
  if (start > end) throw new Error("Tanggal awal melewati tanggal akhir.");
  const endExclusive = new Date(end.getTime() + 86400000);
  return { from, to, start, end, endExclusive };
}
export async function getReport(period: ReturnType<typeof reportPeriod>, db = getPrisma()) {
  const agendaDate = { gte: period.start, lte: period.end };
  const [incoming, outgoing, grouped, types] = await Promise.all([
    db.agendaEntry.count({ where: { direction: "MASUK", agendaDate } }),
    db.agendaEntry.count({ where: { direction: "KELUAR", agendaDate } }),
    db.application.groupBy({ by: ["letterTypeId"], where: { submittedAt: { gte: period.start, lt: period.endExclusive } }, _count: { id: true } }),
    db.letterType.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);
  const counts = new Map(grouped.map(row => [row.letterTypeId, row._count.id]));
  const byType = types.map(type => ({ id: type.id, name: type.name, count: counts.get(type.id) ?? 0 }));
  return { incoming, outgoing, applications: byType.reduce((sum, row) => sum + row.count, 0), byType };
}

import { currentUser } from "@/lib/access";
import { getReport, reportPeriod } from "@/lib/reporting";

export async function GET(request: Request) {
  const user = await currentUser();
  if (!user) return Response.json({ pesan: "Sesi berakhir." }, { status: 401 });
  if (user.role !== "ADMIN_JURUSAN") return Response.json({ pesan: "Akses ditolak." }, { status: 403 });
  const url = new URL(request.url);
  let period;
  try { period = reportPeriod({ from: url.searchParams.get("from") ?? undefined, to: url.searchParams.get("to") ?? undefined }); }
  catch { return Response.json({ pesan: "Periode tidak valid." }, { status: 400 }); }
  const data = await getReport(period);
  const escape = (value: string | number) => `"${String(value).replaceAll('"', '""')}"`;
  const rows: Array<Array<string | number>> = [["Periode awal", period.from], ["Periode akhir", period.to], [], ["Kategori", "Jenis", "Jumlah"], ["Surat", "Masuk", data.incoming], ["Surat", "Keluar", data.outgoing], ["Pengajuan", "Semua jenis", data.applications], ...data.byType.map(row => ["Pengajuan", row.name, row.count])];
  const csv = `\uFEFF${rows.map(row => row.map(escape).join(",")).join("\r\n")}`;
  return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="laporan-surat-${period.from}-${period.to}.csv"`, "Cache-Control": "private, no-store" } });
}

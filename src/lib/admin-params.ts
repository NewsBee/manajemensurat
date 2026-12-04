export function calendarDate(value: string) {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00.000Z`) : new Date(NaN);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) throw new Error("Tanggal tidak valid.");
  return date;
}
export function pageNumber(value: string | undefined) {
  const number = Number(value ?? 1);
  return Number.isSafeInteger(number) && number > 0 ? Math.min(number, 100000) : 1;
}
export const PAGE_SIZE = 20;
export function dateBounds(from: string | undefined, to: string | undefined) {
  const start = from ? calendarDate(from) : undefined;
  const end = to ? calendarDate(to) : undefined;
  if (start && end && start > end) throw new Error("Tanggal awal melewati tanggal akhir.");
  return { gte: start, lte: end };
}
export function shortText(value: FormDataEntryValue | null, max: number) {
  const result = String(value ?? "").trim();
  if (result.length > max) throw new Error("Isian terlalu panjang.");
  return result;
}

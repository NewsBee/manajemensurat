import Link from "next/link";

export function Pagination({
  pathname, search, page, total, size = 20,
}: {
  pathname: string;
  search: Record<string, string | undefined>;
  page: number;
  total: number;
  size?: number;
}) {
  const pages = Math.max(1, Math.ceil(total / size));
  const href = (value: number) => {
    const params = new URLSearchParams();
    for (const [key, item] of Object.entries(search)) {
      if (item && key !== "page") params.set(key, item);
    }
    params.set("page", String(value));
    return `${pathname}?${params}`;
  };
  return (
    <nav aria-label="Halaman daftar" className="mt-6 flex flex-wrap items-center gap-3 text-sm">
      <span className="mr-auto text-slate-600">Halaman {Math.min(page, pages)} dari {pages} · {total} data</span>
      {page > 1 && <Link className="rounded-lg border border-[#c9d8d0] bg-white px-4 py-2 font-semibold text-[#17665d] hover:bg-[#edf5f0]" href={href(page - 1)}>← Sebelumnya</Link>}
      {page < pages && <Link className="rounded-lg border border-[#c9d8d0] bg-white px-4 py-2 font-semibold text-[#17665d] hover:bg-[#edf5f0]" href={href(page + 1)}>Berikutnya →</Link>}
    </nav>
  );
}

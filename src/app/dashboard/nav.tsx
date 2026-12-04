"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function DashboardNav({ items }: { items: { href: string; label: string; badge?: number }[] }) {
  const pathname = usePathname();
  const selected = items
    .filter(({ href }) => pathname === href || (href !== "/dashboard" && pathname.startsWith(`${href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href
    ?? (pathname.startsWith("/dashboard/pengajuan/") && items.some(({ href }) => href === "/dashboard/antrean") ? "/dashboard/antrean" : undefined)
    ?? (pathname.startsWith("/dashboard/pengajuan/") && items.some(({ href }) => href === "/dashboard/pemeriksaan") ? "/dashboard/pemeriksaan" : undefined);
  return (
    <nav aria-label="Menu utama" className="flex gap-1 overflow-x-auto border-t border-white/10 px-4 pb-4 pt-3 lg:flex-col lg:overflow-visible lg:border-0 lg:px-4 lg:py-2">
      {items.map(({ href, label, badge }) => {
        const active = selected === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            aria-label={badge ? `${label}, ${badge} belum dibaca` : undefined}
            className={`flex shrink-0 items-center justify-between gap-2 rounded-lg px-3.5 py-2.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white lg:w-full ${active ? "bg-white text-[#123a3b] shadow-sm" : "text-teal-50/80 hover:bg-white/10 hover:text-white"}`}
          >
            <span>{label}</span>
            {!!badge && <span className={`inline-flex min-w-6 items-center justify-center rounded-full px-1.5 py-0.5 text-xs font-bold tabular-nums ${active ? "bg-[#17665d] text-white" : "bg-[#d6b874] text-[#173739]"}`}>{badge > 99 ? "99+" : badge}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

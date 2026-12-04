import Link from "next/link";
import Image from "next/image";
import { currentUser } from "@/lib/access";

export default async function Home() {
  const user = await currentUser();
  const destination = user ? "/dashboard" : "/login";

  return (
    <main className="min-h-dvh bg-[#f6f7f3] text-[#163235]">
      <div className="mx-auto flex min-h-dvh max-w-7xl flex-col px-6 sm:px-10 lg:px-14">
        <header className="flex items-center justify-between gap-4 border-b border-[#d8e1db] py-5">
          <div className="flex items-center gap-3">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-white p-1.5 shadow-sm ring-1 ring-[#dce5df]">
              <Image src="/untan-logo.png" alt="Lambang Universitas Tanjungpura" width={38} height={38} priority className="h-full w-full object-contain" />
            </span>
            <div>
              <p className="text-sm font-bold tracking-wide">ARSITEKTUR UNTAN</p>
              <p className="text-xs text-slate-600">Universitas Tanjungpura</p>
            </div>
          </div>
          <Link href={destination} className="rounded-lg border border-[#b8ccc4] px-4 py-2 text-sm font-semibold transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17665d]">
            {user ? "Dashboard" : "Masuk"}
          </Link>
        </header>

        <section className="grid flex-1 items-center gap-10 py-14 lg:grid-cols-[1fr_0.9fr] lg:gap-16 lg:py-20">
          <div className="max-w-2xl">
            <p className="mb-5 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.2em] text-[#267368]"><span className="h-px w-9 bg-[#c6a867]" /> Jurusan Arsitektur</p>
            <h1 className="text-4xl font-semibold leading-tight tracking-tight sm:text-5xl lg:text-6xl">Layanan persuratan Arsitektur UNTAN</h1>
            <p className="mt-6 max-w-xl text-base leading-8 text-slate-600 sm:text-lg">Tempat mengajukan surat, mengikuti prosesnya, dan menerima hasil dari Jurusan Arsitektur Universitas Tanjungpura.</p>
            <Link href={destination} className="mt-9 inline-flex items-center gap-3 rounded-xl bg-[#17665d] px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#17665d]/15 transition hover:bg-[#10544c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17665d]">
              {user ? "Buka dashboard" : "Masuk ke layanan"} <span aria-hidden="true">→</span>
            </Link>
          </div>

          <div aria-hidden="true" className="relative min-h-[260px] overflow-hidden rounded-3xl bg-[#123a3b] shadow-xl shadow-[#123a3b]/15 sm:min-h-[340px] lg:min-h-[440px]">
            <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(200,232,218,0.09)_1px,transparent_1px),linear-gradient(to_bottom,rgba(200,232,218,0.09)_1px,transparent_1px)] bg-[size:36px_36px]" />
            <svg viewBox="0 0 560 430" fill="none" className="absolute inset-0 h-full w-full rotate-[-7deg] p-5 text-[#b9dfd3]/60">
              <g stroke="currentColor" strokeWidth="2">
                <path d="M65 75h430v280H65zM95 105h370v220H95z" strokeWidth="3" />
                <path d="M95 175h185M280 105v220M370 105v135M370 240h95M95 255h185M180 255v70M280 240h90M95 325h370" />
                <path d="M95 215h185M180 175v80M370 160h95M280 285h90" strokeDasharray="8 8" />
                <path d="M65 55h430M45 75v280M515 75v280M65 375h430" opacity=".45" />
                <circle cx="280" cy="255" r="28" /><path d="M280 227v28h28" />
              </g>
              <g fill="currentColor"><circle cx="65" cy="75" r="5" /><circle cx="495" cy="75" r="5" /><circle cx="65" cy="355" r="5" /><circle cx="495" cy="355" r="5" /></g>
            </svg>
            <span className="absolute bottom-5 left-6 border-l border-[#d2b575] pl-3 text-xs font-medium uppercase tracking-[0.18em] text-white/75">Ruang, proses, dan arsip</span>
          </div>
        </section>

        <footer className="border-t border-[#d8e1db] py-5 text-xs text-slate-500">Jurusan Arsitektur · Universitas Tanjungpura</footer>
      </div>
    </main>
  );
}

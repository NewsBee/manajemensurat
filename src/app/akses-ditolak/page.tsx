import Link from "next/link";

export default function Denied() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#f4f7f5] px-6 py-12 text-[#193435]">
      <div className="w-full max-w-lg rounded-2xl border border-[#dce7e1] bg-white p-7 shadow-xl shadow-[#193435]/5 sm:p-10">
        <span aria-hidden="true" className="flex size-12 items-center justify-center rounded-xl bg-amber-50 text-xl text-amber-800">!</span>
        <p className="mt-7 text-xs font-bold uppercase tracking-[0.2em] text-[#267368]">Akses terbatas</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">Akses ditolak</h1>
        <p className="mt-4 leading-7 text-slate-600">Akun Anda tidak memiliki izin untuk membuka halaman atau data ini.</p>
        <Link href="/dashboard" className="mt-7 inline-flex rounded-xl bg-[#17665d] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#10544c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17665d]">Kembali ke dashboard →</Link>
      </div>
    </main>
  );
}

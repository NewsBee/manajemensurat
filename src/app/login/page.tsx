import { currentUser } from "@/lib/access";
import Image from "next/image";
import { redirect } from "next/navigation";
import { GoogleLoginForm, LoginForm } from "./form";

type LoginQuery = { error?: string; expired?: string; loggedout?: string };

export default async function Login({ searchParams }: { searchParams: Promise<LoginQuery> }) {
  if (await currentUser()) redirect("/dashboard");
  const query = await searchParams;

  return (
    <main className="grid min-h-dvh bg-[#f5f6f2] text-slate-900 lg:grid-cols-[minmax(0,1.08fr)_minmax(440px,0.92fr)]">
      <section className="relative isolate flex min-h-[320px] flex-col overflow-hidden bg-[#123a3b] px-6 py-7 text-white sm:px-10 lg:min-h-dvh lg:px-14 lg:py-12">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgba(200,232,218,0.08)_1px,transparent_1px),linear-gradient(to_bottom,rgba(200,232,218,0.08)_1px,transparent_1px)] bg-[size:42px_42px]" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-28 -top-40 -z-10 size-[440px] rounded-full bg-[#64b5a0]/15 blur-3xl lg:size-[650px]" />

        <div className="relative z-10 flex items-center gap-3">
          <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white p-2 shadow-lg shadow-black/15">
            <Image src="/untan-logo.png" alt="Lambang Universitas Tanjungpura" width={44} height={44} priority className="h-full w-full object-contain" />
          </span>
          <div>
            <p className="text-sm font-bold tracking-[0.08em]">ARSITEKTUR UNTAN</p>
            <p className="text-xs text-teal-100/80">Universitas Tanjungpura · Pontianak</p>
          </div>
        </div>

        <svg aria-hidden="true" viewBox="0 0 640 500" fill="none" className="pointer-events-none absolute right-[-110px] top-10 -z-10 h-[390px] w-[500px] rotate-[-8deg] text-teal-100/30 sm:right-[-70px] sm:top-1 sm:h-[500px] sm:w-[640px] lg:right-[-125px] lg:top-1/2 lg:h-[620px] lg:w-[760px] lg:-translate-y-1/2">
          <g stroke="currentColor" strokeWidth="2">
            <path d="M79 392V91h445v301H79Z" strokeWidth="3" />
            <path d="M112 119h383v244H112zM112 187h183M295 119v181M295 274h200M388 119v155M388 274v89M112 300h276M190 300v63" />
            <path d="M190 187v113M230 187v113M112 230h118M388 181h107M295 220h93M112 363h383" strokeDasharray="8 8" />
            <path d="M79 91 53 65m471 26 26-26M79 392l-26 26m471-26 26 26M68 52h467M48 78v324M555 78v324M68 429h467" opacity=".55" />
            <circle cx="295" cy="300" r="32" /><path d="M295 268v32h32" />
          </g>
          <g fill="currentColor" opacity=".8"><circle cx="79" cy="91" r="5" /><circle cx="524" cy="91" r="5" /><circle cx="79" cy="392" r="5" /><circle cx="524" cy="392" r="5" /></g>
        </svg>

        <div className="relative z-10 mt-auto max-w-xl pt-20 lg:pb-8">
          <p className="mb-4 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.24em] text-teal-100/85"><span className="h-px w-9 bg-[#d6b874]" /> Portal layanan jurusan</p>
          <h1 className="max-w-lg text-3xl font-semibold leading-tight tracking-tight sm:text-4xl lg:text-[clamp(2.5rem,3.4vw,4rem)]">Ruang kerja persuratan yang tertata.</h1>
          <p className="mt-4 max-w-md text-sm leading-7 text-teal-50/80 sm:text-base">Ajukan, proses, dan pantau surat Jurusan Arsitektur dalam satu tempat.</p>
        </div>
        <p className="relative z-10 mt-7 hidden border-t border-white/15 pt-5 text-xs tracking-wide text-teal-100/65 lg:block">MANAJEMEN SURAT MASUK DAN KELUAR · JURUSAN ARSITEKTUR</p>
      </section>

      <section className="flex items-center justify-center px-6 py-12 sm:px-10 lg:px-16">
        <div className="w-full max-w-[430px]">
          <div className="mb-8 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#267368]"><span className="size-2 rounded-full bg-[#267368]" /> Akses pengguna</div>
          <h2 className="text-3xl font-semibold tracking-tight text-[#152e30] sm:text-4xl">Selamat datang</h2>
          <p className="mt-3 text-sm leading-6 text-slate-600">Masuk dengan akun yang diberikan oleh Admin Jurusan untuk melanjutkan.</p>

          {query.error && <p role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{query.error === "google" || query.error === "AccessDenied" ? "Login Google ditolak. Pastikan email Google sudah terdaftar dan akun aktif." : query.error === "Configuration" ? "Login Google belum dikonfigurasi. Hubungi admin aplikasi." : "Email atau kata sandi tidak sesuai."}</p>}
          {query.expired && <p role="alert" className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">Sesi berakhir atau akun tidak aktif. Silakan masuk kembali.</p>}
          {query.loggedout && <p role="status" className="mt-6 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-900">Anda telah keluar.</p>}

          <LoginForm />
          {process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET && <><div className="my-5 flex items-center gap-3 text-xs text-slate-500"><span className="h-px flex-1 bg-slate-200" />atau<span className="h-px flex-1 bg-slate-200" /></div><GoogleLoginForm /><p className="mt-3 text-center text-xs leading-5 text-slate-500">Gunakan email Google yang sudah didaftarkan Admin Jurusan.</p></>}

          <p className="mt-9 border-t border-slate-200 pt-6 text-center text-xs leading-5 text-slate-500">Layanan untuk mahasiswa, dosen, Admin Jurusan, dan Ketua Jurusan.</p>
        </div>
      </section>
    </main>
  );
}

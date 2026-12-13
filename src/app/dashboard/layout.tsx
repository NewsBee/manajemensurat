import Image from "next/image";
import Link from "next/link";
import { logout } from "@/app/actions";
import { requireUser } from "@/lib/access";
import { getPrisma } from "@/lib/prisma";
import { DashboardNav } from "./nav";
import { PushSetup } from "./push-setup";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const unread = user.role === "PEMOHON"
    ? await getPrisma().notification.count({ where: { userId: user.id, readAt: null } })
    : 0;
  const roleName = user.role === "PEMOHON"
    ? user.applicantType === "MAHASISWA" ? "Mahasiswa" : "Dosen"
    : user.role === "ADMIN_JURUSAN" ? "Admin Jurusan" : "Ketua Jurusan";
  const menu = user.role === "PEMOHON"
    ? [
        { href: "/dashboard", label: "Ringkasan" },
        { href: "/dashboard/pengajuan", label: "Pengajuan Saya" },
        { href: "/dashboard/pengajuan/baru", label: "Ajukan Surat" },
        { href: "/dashboard/notifikasi", label: "Notifikasi", badge: unread },
      ]
    : user.role === "ADMIN_JURUSAN"
      ? [
          { href: "/dashboard", label: "Dashboard" },
          { href: "/dashboard/antrean", label: "Antrean" },
          { href: "/dashboard/agenda", label: "Agenda Surat" },
          { href: "/dashboard/arsip", label: "Arsip Digital" },
          { href: "/dashboard/laporan", label: "Laporan" },
          { href: "/dashboard/fakultas", label: "Fakultas" },
          { href: "/dashboard/pengguna", label: "Pengguna" },
          { href: "/dashboard/kop", label: "Kop Contoh" },
        ]
      : [
          { href: "/dashboard", label: "Ringkasan" },
          { href: "/dashboard/pemeriksaan", label: "Antrean Pemeriksaan" },
        ];

  return (
    <div className="app-shell min-h-dvh bg-[#f4f7f5] text-[#193435]">
      <div className="mx-auto grid min-h-dvh max-w-[1600px] grid-cols-[minmax(0,1fr)] lg:grid-cols-[250px_minmax(0,1fr)]">
        <aside className="flex min-w-0 flex-col bg-[#123a3b] text-white print:hidden lg:sticky lg:top-0 lg:h-dvh lg:self-start lg:overflow-y-auto">
          <div className="flex items-center justify-between gap-4 px-5 py-5 lg:px-6 lg:py-8">
            <Link href="/" className="flex min-w-0 items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white p-1.5">
                <Image src="/untan-logo.png" alt="Lambang Universitas Tanjungpura" width={34} height={34} className="h-full w-full object-contain" />
              </span>
              <span className="min-w-0">
                <strong className="block whitespace-nowrap text-xs tracking-[0.04em]">ARSITEKTUR UNTAN</strong>
                <span className="block text-xs text-teal-100/75">Layanan persuratan</span>
              </span>
            </Link>
            <form action={logout} className="lg:hidden">
              <button className="rounded-lg border border-white/25 px-3 py-2 text-xs font-semibold text-white hover:bg-white/10">Keluar</button>
            </form>
          </div>

          <DashboardNav items={menu} />
          <PushSetup />

          <div className="mt-auto hidden px-6 pb-7 pt-8 lg:block">
            <div className="rounded-xl border border-white/15 bg-white/5 p-4">
              <p className="text-xs uppercase tracking-widest text-teal-100/65">{roleName}</p>
              <p className="mt-1 truncate text-sm font-semibold" title={user.name}>{user.name}</p>
              <form action={logout} className="mt-4 border-t border-white/15 pt-3">
                <button className="w-full rounded-lg px-3 py-2 text-left text-sm text-teal-50 transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white">Keluar dari aplikasi</button>
              </form>
            </div>
          </div>
        </aside>

        <div className="min-w-0">
          <header className="flex items-center justify-between gap-4 border-b border-[#dbe6df] bg-white/90 px-5 py-4 print:hidden sm:px-8 lg:px-10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.17em] text-[#267368]">Portal persuratan</p>
              <p className="mt-0.5 text-sm text-slate-600">Jurusan Arsitektur · Universitas Tanjungpura</p>
            </div>
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-[#193435]">{user.name}</p>
              <p className="text-xs text-slate-500">{roleName}</p>
            </div>
          </header>
          <main className="dashboard-content mx-auto w-full max-w-6xl px-5 py-7 sm:px-8 sm:py-10 lg:px-10">{children}</main>
        </div>
      </div>
    </div>
  );
}

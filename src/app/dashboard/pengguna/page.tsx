import { requireUser } from "@/lib/access";
import { getPrisma } from "@/lib/prisma";
import { NewUserForm } from "./form";

const errorMessages: Record<string, string> = {
  email: "Masukkan alamat email yang valid.",
  name: "Nama harus terdiri dari 2 sampai 120 karakter.",
  role: "Pilih peran yang valid.",
  applicantType: "Pilih jenis pemohon.",
  student: "Lengkapi NIM dan program studi mahasiswa.",
  lecturer: "Lengkapi NIP dan unit akademik dosen.",
  password: "Kata sandi harus terdiri dari 12 sampai 128 karakter.",
  confirm: "Konfirmasi kata sandi tidak sama.",
  duplicate: "Email, NIM, atau NIP sudah digunakan. Periksa kembali data pengguna.",
  save: "Akun belum berhasil disimpan. Silakan coba lagi.",
};

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ created?: string; error?: string }> }) {
  await requireUser(["ADMIN_JURUSAN"]);
  const query = await searchParams;
  const recent = await getPrisma().user.findMany({
    orderBy: { createdAt: "desc" },
    take: 10,
    select: { id: true, name: true, email: true, role: true, applicantType: true, nim: true, nip: true, isActive: true },
  });

  return <>
    <p className="text-sm font-semibold text-[#267368]">Administrasi akun</p>
    <h1 className="mt-2 text-3xl sm:text-4xl">Pengguna</h1>
    <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">Tambahkan mahasiswa, dosen, atau petugas yang diberi kewenangan oleh jurusan. Tidak ada pendaftaran akun publik.</p>
    {query.created && <p role="status" className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">Akun baru berhasil dibuat dan dapat digunakan untuk login.</p>}
    {query.error && <p role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-900">{errorMessages[query.error] ?? "Data pengguna tidak valid."}</p>}
    <div className="mt-7"><NewUserForm /></div>

    <section className="mt-8 rounded-2xl border border-[#dce7e1] bg-white p-5 shadow-sm sm:p-7">
      <h2 className="text-xl font-semibold">Akun terbaru</h2>
      <div className="mt-4 overflow-x-auto">
        <table className="min-w-[650px] w-full border-collapse text-left text-sm">
          <thead><tr className="border-b border-[#dce7e1] text-xs uppercase tracking-wide text-slate-500"><th className="py-3 pr-4">Nama</th><th className="py-3 pr-4">Email</th><th className="py-3 pr-4">Peran</th><th className="py-3 pr-4">NIM/NIP</th><th className="py-3">Status</th></tr></thead>
          <tbody>{recent.map(user => <tr key={user.id} className="border-b border-[#eef2ef] last:border-0"><td className="py-3 pr-4 font-medium">{user.name}</td><td className="py-3 pr-4">{user.email}</td><td className="py-3 pr-4">{user.role === "PEMOHON" ? user.applicantType === "MAHASISWA" ? "Mahasiswa" : "Dosen" : user.role === "ADMIN_JURUSAN" ? "Admin Jurusan" : "Ketua Jurusan"}</td><td className="py-3 pr-4">{user.nim ?? user.nip ?? "—"}</td><td className="py-3">{user.isActive ? "Aktif" : "Nonaktif"}</td></tr>)}</tbody>
        </table>
      </div>
    </section>
  </>;
}

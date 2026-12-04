import type { ApplicationStatus } from "@/generated/prisma/enums";

type View = { where: string; actor: string; action: string };
const views: Record<ApplicationStatus, View> = {
  DRAF: { where: "Draf belum dikirim", actor: "Pemohon", action: "Lengkapi dan kirim pengajuan." },
  DIAJUKAN: { where: "Menunggu verifikasi jurusan", actor: "Admin Jurusan", action: "Tidak ada tindakan saat ini." },
  VERIFIKASI_ADMIN: { where: "Diverifikasi jurusan", actor: "Admin Jurusan", action: "Tidak ada tindakan saat ini." },
  PERLU_PERBAIKAN_PEMOHON: { where: "Perbaikan pengajuan", actor: "Pemohon", action: "Baca catatan, perbaiki, lalu kirim ulang." },
  PENYUSUNAN_DRAF: { where: "Surat disusun jurusan", actor: "Admin Jurusan", action: "Tidak ada tindakan saat ini." },
  PEMERIKSAAN_KETUA: { where: "Surat diperiksa jurusan", actor: "Ketua Jurusan", action: "Tidak ada tindakan saat ini." },
  PERLU_REVISI_DRAF: { where: "Redaksi surat disesuaikan jurusan", actor: "Admin Jurusan", action: "Tidak ada tindakan saat ini." },
  MENUNGGU_TANDA_TANGAN: { where: "Menunggu tanda tangan jurusan", actor: "Admin Jurusan dan Ketua Jurusan", action: "Tidak ada tindakan saat ini." },
  SURAT_JURUSAN_SIAP: { where: "Surat jurusan bertanda tangan terarsip", actor: "Admin Jurusan", action: "Menunggu hasil disediakan." },
  PENGANTAR_FAKULTAS_SIAP: { where: "Pengantar fakultas bertanda tangan terarsip", actor: "Admin Jurusan", action: "Menunggu pengiriman ke fakultas." },
  DIKIRIM_KE_FAKULTAS: { where: "Pengantar dikirim ke fakultas", actor: "Fakultas; progres dicatat Admin Jurusan", action: "Tidak ada tindakan saat ini." },
  DITERIMA_FAKULTAS: { where: "Pengantar diterima fakultas", actor: "Fakultas; progres dicatat Admin Jurusan", action: "Tidak ada tindakan saat ini." },
  DIPROSES_FAKULTAS: { where: "Kelengkapan ditindaklanjuti ke fakultas", actor: "Fakultas; progres dicatat Admin Jurusan", action: "Tidak ada tindakan saat ini." },
  PERLU_KELENGKAPAN_FAKULTAS_PEMOHON: { where: "Fakultas meminta kelengkapan", actor: "Pemohon", action: "Baca catatan, unggah lampiran tambahan, lalu kirim kelengkapan." },
  PERLU_KELENGKAPAN_FAKULTAS_ADMIN: { where: "Kelengkapan menunggu tindak lanjut jurusan", actor: "Admin Jurusan", action: "Tidak ada tindakan saat ini." },
  HASIL_FAKULTAS_DITERIMA: { where: "Surat akhir fakultas diterima jurusan", actor: "Admin Jurusan", action: "Menunggu hasil disediakan." },
  HASIL_TERSEDIA: { where: "Hasil tersedia", actor: "Pemohon untuk digital; Admin Jurusan untuk fisik", action: "Unduh dan konfirmasi hasil digital, atau ambil dokumen fisik." },
  SELESAI: { where: "Hasil diterima; pengajuan selesai", actor: "Tidak ada", action: "Tidak ada tindakan." },
  DITOLAK: { where: "Pengajuan ditolak", actor: "Tidak ada", action: "Baca alasan pada riwayat." },
  DIBATALKAN: { where: "Pengajuan dibatalkan", actor: "Tidak ada", action: "Tidak ada tindakan." },
};
export function statusView(status: ApplicationStatus) { return views[status]; }

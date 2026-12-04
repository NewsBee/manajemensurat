# Proses bisnis persuratan Jurusan Arsitektur UNTAN

Dokumen ini menjadi acuan wajib untuk implementasi. Pengajuan pemohon, verifikasi
admin, penyusunan dan pemeriksaan draf, serta pencatatan surat bertanda tangan
sudah memiliki alur antarmuka dan aturan status di server.

## Peran

1. **Pemohon**: mahasiswa dan dosen yang mengajukan permohonan kepada jurusan.
2. **Admin Jurusan**: staf yang mengurus persuratan.
3. **Ketua Jurusan**: pejabat yang memeriksa dan menandatangani surat jurusan.

Fakultas belum memiliki akun pada versi awal. Progres fakultas dicatat oleh admin
berdasarkan informasi yang benar-benar diterima, bukan perkiraan atau progres
otomatis yang belum terkonfirmasi.

## Pengajuan oleh pemohon

Mahasiswa/dosen mengirim pengajuan kepada jurusan dan dapat melampirkan surat
pengajuan asli. Pemohon tidak dapat membuat surat resmi berkop jurusan.

## Jalur jurusan

1. Admin menyusun surat resmi berkop jurusan berdasarkan pengajuan.
2. Ketua jurusan memeriksa draf surat.
3. Setelah pemeriksaan, surat ditandatangani oleh ketua jurusan.
4. Surat disampaikan kepada pemohon.

## Jalur fakultas

1. Jurusan membuat surat pengantar berkop jurusan.
2. Surat pengantar ditandatangani ketua jurusan.
3. Admin meneruskan surat pengantar ke fakultas.
4. Fakultas menerbitkan surat akhir bercap.
5. Admin menerima dan mengunggah hasil dari fakultas.

**Pengiriman surat pengantar ke fakultas belum menyelesaikan pengajuan.** Surat
pengantar dan surat akhir merupakan dokumen berbeda. Sistem tidak boleh menganggap
surat akhir sudah terbit hanya karena surat pengantar sudah dikirim.

## Dokumen dan versi

Satu pengajuan dapat memiliki:

- Surat pengajuan asli dari pemohon.
- Lampiran pendukung.
- Beberapa versi draf.
- Surat pengantar.
- Surat akhir.

Setiap dokumen harus tetap dapat dibedakan jenis dan versinya. Draf baru tidak
boleh menghilangkan identitas versi sebelumnya. Surat pengantar tidak boleh
ditampilkan sebagai surat akhir.

## Nomor pengajuan dan surat

Nomor pelacakan pengajuan berbeda dari nomor surat resmi. Nomor resmi dicatat
sesuai penerbitnya: jurusan atau fakultas. Jangan menggunakan nomor pelacakan
sebagai nomor resmi atau mengarang format penomoran surat.

## Bahasa dan identitas resmi

- Gunakan bahasa Indonesia untuk antarmuka.
- Jangan mengarang logo, kop resmi, format nomor surat, nama pejabat, tanda tangan,
  atau cap UNTAN.
- Aset dan format resmi hanya dapat diterapkan setelah diberikan atau dikonfirmasi
  oleh pihak berwenang.

## Batas implementasi saat ini

Model data bisnis tersedia; lihat [skema database](skema-database.md). Admin dapat
meminta perbaikan, menolak, atau menerima pengajuan dan menentukan jalurnya.
Pemohon dapat mengirim ulang perbaikan dengan nomor pelacakan yang sama. Admin
menyimpan versi draf baru, lalu ketua jurusan menyetujui atau meminta revisi
redaksi yang hanya terlihat petugas. Persetujuan draf terpisah dari unggahan hasil
bertanda tangan. Admin mencatat nomor serta tanggal surat secara manual; unggahan
surat bertanda tangan membuat satu agenda keluar. Hasil jalur jurusan dapat
disediakan kepada pemohon lewat portal.

Konfigurasi kop dan pratinjau cetak selalu ditandai sebagai contoh sampai aset
resmi diberikan. Integrasi tanda tangan elektronik tidak tersedia. Admin dapat
mencatat pengiriman pengantar ke fakultas, konfirmasi penerimaan jika ada,
permintaan kelengkapan, surat akhir bercap beserta agenda masuk, dan penyediaan
hasil. Fakultas tetap tidak memiliki akun. Permintaan kelengkapan kepada
pemohon membuat notifikasi dan mengizinkan lampiran tambahan pada pengajuan
yang sama. Permintaan untuk admin hanya muncul dalam antrean petugas.

Hasil digital dapat diunduh setelah admin menyediakannya, lalu pemohon
mengonfirmasi penerimaan. Untuk hasil fisik, admin mencatat tanggal serta
penerimanya. Status **Hasil tersedia** mendahului **Selesai**. Surat pengantar
fakultas dan bukti pengirimannya tidak menjadi hasil akhir pemohon.

## Administrasi harian

Surat masuk eksternal dan surat keluar manual boleh dicatat tanpa pengajuan.
Jika surat pengajuan asli dari pemohon perlu masuk agenda, admin menghubungkan
agenda dengan dokumen yang sudah disimpan dan pengajuan asalnya. Nomor agenda
berbeda dari nomor surat resmi serta nomor pelacakan. Arsip dan laporan
menghitung surat menurut agenda, sedangkan dashboard menghitung pengajuan
menurut status. Satu pengajuan dapat menghasilkan lebih dari satu surat.

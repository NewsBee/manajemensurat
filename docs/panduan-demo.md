# Panduan demo singkat

Gunakan database pengembangan yang telah dimigrasikan dan di-seed. Akun berikut memakai password yang diisikan melalui `SEED_DEV_PASSWORD` saat seed; pada contoh lokal dalam README nilainya `123qwerty`. Semua identitas dan dokumen demo bersifat fiktif.

| Langkah | Akun/role | Tindakan |
| --- | --- | --- |
| 1 | `mahasiswa.dev@example.test` — Pemohon | Masuk, buka **Ajukan Surat**, pilih **Surat Survei**, isi lokasi, tujuan, tanggal, dan peserta kelompok. Simpan draf, unggah surat pengajuan asli serta lampiran, lalu kirim. Catat nomor pelacakan. |
| 2 | `admin.dev@example.test` — Admin Jurusan | Buka antrean, lihat pengajuan mahasiswa dan berkasnya, lalu **Minta perbaikan** dengan catatan spesifik. |
| 3 | Mahasiswa — Pemohon | Buka notifikasi dan detail pengajuan. Unggah lampiran baru, kirim ulang, dan periksa bahwa nomor pelacakan tetap sama. |
| 4 | Admin Jurusan | Terima pengajuan dengan jalur **Terbit di jurusan**, buka editor, simpan draf versi 1, lalu kirim ke Ketua Jurusan. |
| 5 | `ketua.dev@example.test` — Ketua Jurusan | Buka antrean pemeriksaan, baca berkas, lalu **Minta revisi admin**. |
| 6 | Admin Jurusan, lalu Ketua Jurusan | Admin menyimpan draf versi 2 dan mengirimnya. Ketua menyetujui. Periksa riwayat bahwa revisi ketua bersifat internal dan versi 1 tetap ada. |
| 7 | Admin Jurusan, lalu Mahasiswa | Admin mencetak contoh surat, mengunggah file uji bertanda tangan, mencatat nomor/tanggal, dan menyediakan hasil digital. Mahasiswa mengunduh hasil serta **Konfirmasi sudah menerima**. Status menjadi **Selesai**. |
| 8 | `dosen.dev@example.test` — Pemohon | Ajukan **Surat Keterangan** dengan jalur fakultas dan unggah surat pengajuan. |
| 9 | Admin Jurusan dan Ketua Jurusan | Admin menerima jalur fakultas, membuat draf pengantar, ketua menyetujui, lalu admin mengunggah pengantar bertanda tangan. |
| 10 | Admin Jurusan | Catat pengiriman ke fakultas. Status **Dikirim ke fakultas** belum selesai. Jika benar-benar ada konfirmasi, catat tanggal terima terpisah. Unggah surat akhir bercap dari fakultas, isi penerbit, nomor, tanggal, dan tanggal diterima jurusan. |
| 11 | Admin Jurusan, lalu Dosen | Admin menyediakan hasil digital atau fisik. Untuk digital, dosen mengunduh **surat akhir fakultas**, lalu mengonfirmasi penerimaan. Untuk fisik, admin mencatat tanggal dan penerima. |
| 12 | Admin Jurusan | Pada **Agenda**, catat surat masuk eksternal tanpa pengajuan. Cari dokumen lewat **Arsip**, lalu bandingkan agenda masuk, agenda keluar, dan rekap **Laporan**. |

Untuk memeriksa pembatasan akses, coba buka URL pengajuan mahasiswa saat masuk sebagai dosen: halaman detail tidak tersedia. Unduhan file mahasiswa melalui URL langsung juga tidak tersedia bagi dosen. Tindakan agenda hanya tersedia bagi Admin Jurusan.

Pratinjau kop tetap bertanda **CONTOH — BUKAN KOP RESMI**. Jangan memakai dokumen uji sebagai surat resmi.

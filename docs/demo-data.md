# Data simulasi alur pengajuan

Data ini dibuat oleh `npm run db:seed:demo` pada MySQL lokal setelah seed akun pengembangan. Semua identitas dokumen, nomor, pengiriman, tanda tangan, dan cap dalam contoh ini adalah **simulasi yang tidak sah**. PDF menampilkan tulisan `SIMULASI - TIDAK SAH` dan tidak berisi tanda tangan atau cap resmi.

| Pemohon | Nomor pelacakan | Jalur | Nomor surat contoh | Agenda |
| --- | --- | --- | --- | --- |
| `mahasiswa.dev@example.test` | `00000000-0000-4000-8000-000000000101` | Jurusan | `DEMO-JUR-001-TIDAK-RESMI` | Satu surat keluar |
| `dosen.dev@example.test` | `00000000-0000-4000-8000-000000000102` | Fakultas | `DEMO-PENGANTAR-002-TIDAK-RESMI` dan `DEMO-FAK-002-TIDAK-RESMI` | Pengantar keluar, hasil fakultas masuk |

Kedua pengajuan mempunyai riwayat dari pengajuan oleh pemohon, penerimaan admin, penyusunan dan persetujuan draf, pencatatan berkas contoh, penyediaan hasil, sampai konfirmasi penerimaan digital. Contoh fakultas juga mempunyai pencatatan pengiriman pengantar dan penerimaan hasil fakultas. Status akhirnya **Selesai**.

Untuk melihatnya, masuk sebagai pemohon yang tercantum di atas, buka **Pengajuan Saya**, lalu cari perihal berawalan `SIMULASI`. Pemohon dapat melihat dokumen pengajuan asli dan hasil akhirnya. Masuk sebagai Admin Jurusan untuk melihat detail pengajuan, agenda, dan arsip; cari nomor pelacakan atau nomor surat contoh pada **Arsip Digital**. Pada jalur fakultas, pengantar dan hasil fakultas adalah dua dokumen berbeda.

Alur penyerahan nyata: Admin Jurusan menyusun draf dan mengunggah surat jurusan yang sudah ditandatangani atau hasil fakultas yang sudah diterima. Setelah admin menekan **Sediakan hasil** dengan metode digital, pemohon mengunduh hasil dari detail pengajuan dan menekan **Konfirmasi sudah menerima**. Untuk dokumen fisik, admin mencatat tanggal dan nama pengambil. Hasil tersedia dan selesai merupakan dua tahap berbeda.

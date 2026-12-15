# Manajemen Surat Masuk dan Keluar Jurusan Arsitektur UNTAN

Aplikasi Next.js App Router, TypeScript, Tailwind CSS, MySQL 8.4, dan Prisma ORM 7.10.1. Aturan bisnis terdapat di [docs/proses-bisnis.md](docs/proses-bisnis.md); model data di [docs/skema-database.md](docs/skema-database.md).

Untuk instalasi langkah demi langkah di laptop Windows, termasuk Google OAuth dan Firebase Cloud Messaging, baca [panduan instalasi untuk pemula](docs/panduan-instalasi-pemula.md).

## Instalasi dari clone baru

Prasyarat: Node.js 24.11+ (versi 24 LTS), npm, Git, dan Docker Desktop dengan Compose. Contoh ini menjalankan MySQL 8.4 lokal melalui Docker. Jika MySQL 8.4 sudah tersedia, lewati perintah Docker dan arahkan `DATABASE_URL` ke database tersebut.

```powershell
git clone https://github.com/NewsBee/manajemensurat.git
cd manajemensurat
npm ci
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Isi `.env`: `MYSQL_ROOT_PASSWORD`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_DATABASE`, `MYSQL_PORT`, dan `DATABASE_URL`. Samakan user, sandi, nama database, dan port pada `DATABASE_URL` dengan Compose. Isi `AUTH_SECRET` dengan nilai acak. `PRIVATE_UPLOAD_ROOT` menunjuk folder privat yang dapat ditulis proses aplikasi; folder ini harus persisten, tidak berada di `public/`, dan dibackup bersama database. Untuk lokal, nilai `private-uploads` sudah diabaikan Git. Contoh membuat secret:

```powershell
node -e "const fs=require('fs');const p='.env';const s=fs.readFileSync(p,'utf8');fs.writeFileSync(p,s.replace(/^AUTH_SECRET=.*$/m,'AUTH_SECRET='+require('crypto').randomBytes(32).toString('base64url')))"
```

Jalankan database, migration, dan pemeriksaan koneksi:

```powershell
docker compose up -d --wait db
npm run db:deploy
npm run db:status
npm run db:check
```

`.env.example` berisi kredensial contoh untuk pengembangan; ganti sebelum penggunaan lain. Bila port 3306 terpakai, ubah `MYSQL_PORT` dan port pada `DATABASE_URL`, misalnya ke 3307. Database Compose terikat ke `127.0.0.1` dan disimpan dalam volume `mysql_data`. `docker compose down` mempertahankan volume. Jangan gunakan `down -v` jika ingin menyimpan data.

Untuk akun contoh, jalankan sekali setelah migrasi. Password tidak disimpan di repository:

```powershell
$env:ALLOW_DEV_SEED = 'true'
$env:SEED_DEV_PASSWORD = '123qwerty'
npm run db:seed
Remove-Item Env:ALLOW_DEV_SEED, Env:SEED_DEV_PASSWORD
```

Keempat akun `mahasiswa.dev@example.test`, `dosen.dev@example.test`, `admin.dev@example.test`, dan `ketua.dev@example.test` memakai password pengembangan yang diberikan kepada seed. Seed aman dijalankan ulang dan tidak menimpa password akun yang sudah ada. Jalankan aplikasi:

```powershell
npm run dev -- -p 3004
```

Buka `http://localhost:3004/login`. Login dan dashboard tersedia untuk tiga role. Pemohon dapat menyimpan draf, mengunggah PDF/JPG/PNG maksimal 5 MB, dan mengirim pengajuan; admin melihat pengajuan terkirim. Berkas disimpan dalam `private-uploads/` yang diabaikan Git. Simpan folder itu pada volume persisten dan backup bersama database saat deploy.

Untuk mencoba hasil build produksi secara lokal, hentikan server pengembangan, lalu jalankan `npm run build` dan `npm run start -- -p 3004`. Jalankan `docker compose up -d --wait db` lagi setelah komputer dinyalakan jika database tidak berjalan otomatis.

## Cara menggunakan aplikasi

Setelah menjalankan seed pengembangan, masuk menggunakan email di bawah dan kata sandi yang diisi melalui `SEED_DEV_PASSWORD` saat menjalankan seed. Akun ini **hanya untuk pengembangan lokal**.

| Role | Email demo | Pekerjaan utama |
| --- | --- | --- |
| Mahasiswa | `mahasiswa.dev@example.test` | Mengajukan dan memantau surat |
| Dosen | `dosen.dev@example.test` | Mengajukan dan memantau surat |
| Admin Jurusan | `admin.dev@example.test` | Verifikasi, draf, agenda, arsip, komunikasi fakultas, akun |
| Ketua Jurusan | `ketua.dev@example.test` | Memeriksa dan memutuskan draf |

1. **Pemohon:** buka **Ajukan Surat**, pilih jenis surat, isi data dan simpan draf. Buka kembali melalui **Pengajuan Saya**, unggah surat pengajuan asli dan lampiran jika ada, kemudian tekan **Kirim pengajuan**. Catat nomor pelacakan.
2. **Admin Jurusan:** buka **Antrean**, pilih pengajuan, lalu **Terima**, **Minta perbaikan**, atau **Tolak**. Jika diterima, pilih jalur **Terbit di jurusan** atau **Diteruskan ke fakultas**. Buka editor, simpan draf, dan kirim ke Ketua Jurusan.
3. **Ketua Jurusan:** buka **Antrean Pemeriksaan**, baca pengajuan, lampiran, dan draf. Setujui draf atau minta revisi redaksi kepada admin. Revisi draf tidak meminta pemohon memperbaiki berkas.
4. **Admin Jurusan:** setelah draf disetujui, cetak untuk tanda tangan manual. Catat nomor dan tanggal surat serta unggah PDF/JPG/PNG yang **benar-benar sudah ditandatangani**. Sistem mencatat satu agenda keluar.
5. **Jalur jurusan:** admin memilih **Sediakan hasil**. **Jalur fakultas:** admin mencatat pengiriman pengantar; saat surat akhir bercap diterima, unggah hasil fakultas dan catat agenda masuk, lalu pilih **Sediakan hasil**. Pengiriman pengantar saja belum menyelesaikan pengajuan.
6. **Penyerahan digital:** pemohon membuka detail pengajuan, mengunduh surat akhir, lalu menekan **Konfirmasi sudah menerima**. **Penyerahan fisik:** admin mencatat tanggal dan nama pengambil. Status berubah dari **Hasil tersedia** menjadi **Selesai**.

Admin juga dapat membuka **Agenda Surat** untuk surat mandiri, **Arsip Digital** untuk pencarian nomor surat atau pengajuan, **Laporan** untuk rekap/CSV, dan **Pengguna** untuk membuat akun baru. Contoh data dan langkah demo terperinci ada di [docs/panduan-demo.md](docs/panduan-demo.md) serta [docs/demo-data.md](docs/demo-data.md).

### Menambahkan pengguna

Masuk sebagai **Admin Jurusan**, buka menu **Pengguna**, lalu isi nama, email, peran, dan kata sandi awal minimal 12 karakter. Untuk mahasiswa, isi NIM dan program studi; untuk dosen, isi NIP dan unit akademik. Email serta NIM/NIP harus unik. Admin dapat membuat akun petugas hanya jika kewenangannya sudah diberikan oleh jurusan. Akun langsung aktif setelah disimpan dan pengguna dapat masuk tanpa menjalankan seed atau memulai ulang server. Kata sandi disimpan sebagai hash dan tidak dapat dilihat kembali; sampaikan kata sandi awal lewat saluran yang aman. Versi ini belum menyediakan penggantian kata sandi mandiri atau pemulihan akun.

### Login dengan Google (opsional)

Login Google memakai OAuth dari Google Auth Platform dan sesi NextAuth yang sama dengan login kata sandi. Di Google Cloud project yang terkait Firebase, atur **Google Auth Platform → Branding/Audience**, lalu buat **OAuth Client ID** bertipe **Web application** pada menu **Clients**. Untuk pengujian lokal, daftarkan **Authorized JavaScript origin** `http://localhost:3004` dan **Authorized redirect URI** `http://localhost:3004/api/auth/callback/google`. Jika consent screen masih dalam mode testing, tambahkan alamat Google penguji pada daftar test users. Untuk server publik, tambahkan origin dan callback HTTPS yang sesuai dengan domain server. Nilai callback harus sama persis, termasuk port dan path.

Isi `AUTH_GOOGLE_ID` dan `AUTH_GOOGLE_SECRET` di `.env`, kemudian mulai ulang server; untuk production build, bangun ulang setelah variabel tersedia. Simpan Client Secret hanya di server dan jangan commit `.env`. Tombol Google muncul setelah kedua variabel terisi. Akun Google harus memiliki email terverifikasi yang **sama persis** dengan email pengguna aktif yang telah dibuat Admin Jurusan. Aplikasi tidak membuat akun atau menentukan role dari Google: role tetap di MySQL. Email akun seed `example.test` tidak bisa dipakai untuk login Google; buat akun pengembangan dengan alamat Google asli melalui menu **Pengguna** untuk menguji fitur ini. Jika akun tidak terdaftar atau nonaktif, login ditolak. Firebase Authentication tidak perlu diaktifkan untuk fitur ini.

### Kop contoh dan data demo

Admin Jurusan mengatur teks pada menu **Kop Contoh**. Tampilan itu sengaja diberi penanda **CONTOH — BUKAN KOP RESMI**; ruang lambang, alamat, format nomor, nama pejabat, tanda tangan, dan cap harus dikonfirmasi jurusan sebelum digunakan untuk surat nyata. Admin menyusun draf, Ketua Jurusan memeriksa, dan surat yang sudah ditandatangani diunggah oleh admin. Untuk jalur fakultas, admin mengunggah hasil akhir yang benar-benar diterima dari fakultas. Pemohon menerima file digital melalui detail pengajuan setelah hasil disediakan, lalu menekan **Konfirmasi sudah menerima**; untuk dokumen fisik, admin mencatat pengambilannya.

Untuk membuat dua pengajuan simulasi lengkap pada MySQL lokal, setelah seed akun jalankan:

```powershell
$env:ALLOW_DEMO_SEED = 'true'
npm run db:seed:demo
Remove-Item Env:ALLOW_DEMO_SEED
```

Perintah ini aman diulang dan tidak mengubah pengajuan lain. PDF, nomor surat, penerbit, dan status tanda tangan/cap pada data demo semuanya **simulasi dan tidak sah**. Data demo pertama memakai akun mahasiswa, jalur jurusan, dan agenda keluar; data kedua memakai akun dosen, jalur fakultas, agenda keluar pengantar, serta agenda masuk hasil fakultas. Lihat nomor pelacakan dan tautan detail yang dicetak perintah tersebut. Jangan menjalankan seed demo pada database operasional.

## Alur admin dan ketua jurusan

Masuk sebagai admin, buka antrean di `/dashboard`, lalu buka detail pengajuan. Admin dapat menerima pengajuan dan memilih jalur, meminta perbaikan dengan alasan, atau menolak. Pemohon melihat catatan perbaikan, memperbarui data atau berkas, lalu mengirim ulang menggunakan nomor pelacakan semula. Setelah menerima, admin membuka editor surat, menyimpan draf, dan mengirim versi terbaru ke ketua jurusan. Ketua jurusan membuka antrean pemeriksaan di dashboard, membaca pengajuan dan berkas terkait, lalu menyetujui atau meminta revisi redaksi kepada admin.

Setelah draf disetujui, admin membuka tampilan cetak A4. Kop dan cetakan bertanda **CONTOH — BUKAN KOP RESMI** sampai aset yang sah diberikan. Setelah surat ditandatangani secara manual, admin memasukkan nomor dan tanggal resmi serta mengunggah berkas bertanda tangan. Tindakan ini mencatat dokumen dan agenda keluar satu kali.

Pada jalur fakultas, admin mencatat pengiriman pengantar beserta bukti opsional. Konfirmasi penerimaan hanya dicatat jika benar-benar diterima; tanggal kirim dan tanggal terima terpisah. Admin dapat mencatat permintaan kelengkapan kepada pemohon atau dirinya sendiri. Pemohon yang diminta melengkapi mengunggah lampiran tambahan pada pengajuan yang sama. Saat surat akhir bercap tiba, admin mencatat nomor dan tanggal surat fakultas, tanggal diterima jurusan, serta file; sistem membuat dokumen akhir dan agenda masuk baru. Pengiriman pengantar tidak menutup pengajuan.

Untuk kedua jalur, admin memilih hasil digital atau fisik saat menekan **Sediakan hasil**. Status menjadi **Hasil tersedia**. Unduhan pemohon hanya menampilkan surat akhir sesuai jalur jika dipilih digital; surat pengantar fakultas tidak menjadi hasil. Pemohon mengonfirmasi penerimaan digital, atau admin mencatat tanggal dan penerima dokumen fisik, lalu status menjadi **Selesai**. Pemohon melihat timeline dan notifikasi saat perlu perbaikan, perlu kelengkapan, atau hasil tersedia.

## Administrasi harian

Menu **Agenda** memuat surat masuk dan keluar dengan 20 baris per halaman. Admin dapat mencatat surat masuk eksternal atau surat keluar manual beserta satu file PDF/JPG/PNG maksimal 5 MB. Untuk surat pengajuan asli yang sudah diunggah pemohon, buka **Agendakan surat pengajuan asli**, cari nomor pelacakan lengkap, lalu catat agenda pada dokumen yang ada. Nomor agenda dibuat database; nomor surat diisi sesuai surat dan tidak disamakan dengan nomor pelacakan.

Menu **Arsip** mencari seluruh dokumen tersimpan menurut nomor surat, nomor pengajuan, perihal, pemohon, pengirim, atau penerima. Filter arah, periode tanggal dokumen disimpan, dan jenis surat tersedia. Detail agenda menampilkan file asli serta dokumen lain pada pengajuan yang sama. Surat mandiri tidak memiliki pengajuan.

Dashboard admin menampilkan empat jumlah **pengajuan** dengan tautan ke daftar berhalaman. Menu **Laporan** merekap surat masuk dan keluar dari agenda serta pengajuan per jenis dari tanggal pengajuan. Pilih bulan atau rentang tanggal, lalu cetak atau ekspor CSV. Satu pengajuan fakultas dapat dihitung sebagai satu pengajuan, satu pengantar keluar, dan satu hasil masuk.

## Notifikasi push FCM

Notifikasi dalam aplikasi tetap disimpan di MySQL. FCM menambahkan pemberitahuan browser ketika ada pengajuan baru, draf menunggu Ketua Jurusan, revisi, pembaruan jalur fakultas, atau hasil tersedia. Pengguna harus menekan **Aktifkan notifikasi browser** di sidebar dan menyetujui izin browser pada setiap perangkat. Klik notifikasi membuka detail pengajuan; sesi login dan hak akses tetap diperiksa oleh server.

Untuk mengaktifkannya, siapkan project Firebase dan Web App, lalu salin konfigurasi Web App ke enam variabel `NEXT_PUBLIC_FIREBASE_*` pada `.env`. Dari **Cloud Messaging**, buat Web Push certificate/VAPID key dan isi `NEXT_PUBLIC_FIREBASE_VAPID_KEY`. Isi `FIREBASE_PROJECT_ID` sesuai project tersebut. Buat service account Firebase Admin, simpan file JSON **di luar repository**, lalu isi `GOOGLE_APPLICATION_CREDENTIALS` dengan path absolutnya. Isi `APP_BASE_URL` dengan `http://localhost:3004` untuk uji pada laptop yang sama, atau URL HTTPS aplikasi pada server publik (tanpa slash akhir). Setelah mengubah variabel `NEXT_PUBLIC_*`, build ulang dan mulai ulang server. Jangan menaruh private key atau isi JSON service account dalam repository.

Perubahan status membuat antrean push dalam MySQL dan mencoba mengirim sesudah respons. Jalankan `npm run push:worker` sebagai proses terpisah untuk mencoba ulang antrean tiap menit jika Firebase sempat gagal. Worker memerlukan `.env` yang sama dengan aplikasi. Pada laptop lokal tanpa konfigurasi Firebase, fitur push tidak tampil dan aplikasi persuratan tetap berjalan. Uji lokal dapat dilakukan melalui `http://localhost:3004` pada browser di laptop yang menjalankan aplikasi; perangkat lain memerlukan URL HTTPS yang dapat dijangkau. Untuk server publik, gunakan HTTPS; domain khusus tidak wajib. Push mungkin terlambat atau tidak tampil jika browser/perangkat memblokir notifikasi; status resmi tetap ada di aplikasi dan MySQL.

## Prisma dan pemeriksaan

Prisma 7 memakai URL pada `prisma.config.ts` serta adapter `@prisma/adapter-mariadb` untuk server MySQL. Rujukan: [dokumentasi resmi Prisma MySQL](https://www.prisma.io/docs/orm/v7/core-concepts/supported-databases/mysql). Gunakan `src/lib/prisma.ts` hanya di sisi server. Nomor pelacakan dibuat dengan UUID unik dan nomor agenda dengan AUTO_INCREMENT; keduanya tidak menggunakan pola baca nomor terakhir.

```powershell
npm run db:validate
npm run db:generate
npm run lint
npm run typecheck
npm run build
npm run test:db
npm run db:status
npm run db:studio
```

Studio dibuka dari URL yang dicetak `npm run db:studio`. Lihat `applications`, lalu cocokkan `id` dengan `documents.applicationId`; untuk tiap dokumen lihat `document_versions.documentId` dan `agenda_entries.documentId`/`documentVersion`. Agenda mandiri memiliki `documents.applicationId = null`.

Migrasi MySQL baru tersimpan di `prisma/migrations`. Data percobaan dari mesin sebelumnya disimpan terpisah dalam `.local-db/` dan tidak dihapus. Data lama tidak otomatis masuk MySQL; lakukan ekspor dan impor tersendiri jika ada pengajuan yang ingin dipertahankan. Jangan mengarahkan migrasi MySQL ke database yang sudah berisi tabel aplikasi tanpa meninjau baseline. Tidak ada reset otomatis.

Pada lingkungan pemeriksaan akhir, port 3306 ditempati MariaDB 10.4.32 dari XAMPP. Untuk uji browser, dibuat database `manajemen_surat_codex_test_final_20261203` yang terpisah. Schema pengujian diisi dengan `prisma db push`; ini **bukan** bukti bahwa migration MySQL 8.4 berhasil dijalankan. Data aplikasi yang sudah ada tidak direset. Uji browser pada database terpisah membuktikan alur antarmuka dan relasi data yang disebut dalam [panduan demo](docs/panduan-demo.md). Migration MySQL 8.4 tetap perlu diverifikasi pada server MySQL 8.4 yang tersedia untuk proyek.

Untuk menjalankan uji browser ulang, sediakan database lokal kosong dengan nama yang mengandung `codex_test`, terapkan migration MySQL 8.4, lalu seed. Jalankan aplikasi dengan `DATABASE_URL` mengarah ke database tersebut, `PRIVATE_UPLOAD_ROOT` mengarah ke folder pengujian terpisah, dan `PORT=34567`. Pada terminal lain, set `DATABASE_URL` serta `E2E_BASE_URL=http://localhost:34567`, lalu jalankan `npm run test:e2e` dan `npm run test:e2e:duplicates`. Browser pengujian memakai Microsoft Edge pada path Windows standar; jika berbeda, isi `E2E_BROWSER_PATH`. Uji ini membuat data fiktif dan tidak boleh diarahkan ke database operasional.

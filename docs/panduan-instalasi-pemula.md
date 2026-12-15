# Panduan instalasi untuk pemula (Windows)

Panduan ini menjalankan aplikasi di **laptop sendiri** melalui `http://localhost:3004`. Database aplikasi adalah **MySQL**, sedangkan Firebase hanya mengirim notifikasi browser. Google OAuth adalah pilihan login tambahan; aplikasi tetap bisa dipakai dengan email dan kata sandi tanpa Google OAuth maupun Firebase.

## 1. Siapkan program di laptop

Pasang [Git](https://git-scm.com/download/win), [Node.js 24 LTS](https://nodejs.org/en/download), dan [Docker Desktop](https://docs.docker.com/desktop/setup/install/windows-install/). Buka Docker Desktop dan tunggu sampai mesinnya berjalan. Buka **PowerShell** atau terminal di VS Code, lalu periksa:

```powershell
git --version
node --version
npm --version
docker compose version
```

Node harus versi 24.11 atau lebih baru, tetapi masih versi 24. Jika `docker` tidak dikenal, buka ulang terminal setelah instalasi. Jika Docker Desktop meminta WSL 2, selesaikan pengaturannya lalu restart laptop.

## 2. Unduh source code dan buat konfigurasi lokal

```powershell
git clone https://github.com/NewsBee/manajemensurat.git
cd manajemensurat
npm ci
Copy-Item .env.example .env
```

Jika folder project sudah ada, buka folder tersebut dan jalankan `git pull` lalu `npm ci`. **Jangan menimpa `.env` yang sudah berisi konfigurasi** dan jangan menjalankan seed pada database operasional.

Buka `.env` dengan VS Code. Nilai contoh MySQL boleh dipakai **hanya di laptop pengembangan**. Pastikan `DATABASE_URL` memakai nama pengguna, kata sandi, port, dan nama database yang sama dengan `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_PORT`, dan `MYSQL_DATABASE`. Bila port 3306 sudah terpakai, ubah `MYSQL_PORT=3307` dan port pada `DATABASE_URL` menjadi `3307`.

Isi `AUTH_SECRET` dengan nilai acak. Cara otomatis di PowerShell:

```powershell
node -e "const fs=require('fs');const p='.env';const s=fs.readFileSync(p,'utf8');fs.writeFileSync(p,s.replace(/^AUTH_SECRET=.*$/m,'AUTH_SECRET='+require('crypto').randomBytes(32).toString('base64url')))"
```

Biarkan `PRIVATE_UPLOAD_ROOT=private-uploads` untuk uji lokal. Berkas surat disimpan secara privat di folder itu, di luar `public`. Folder `.env`, `secrets`, `private-uploads`, dan database lokal **tidak ikut Git**; cadangkan semuanya secara terpisah bila ingin memindahkan data nyata ke laptop lain.

## 3. Jalankan MySQL dan buat tabel

```powershell
docker compose up -d --wait db
npm run db:deploy
npm run db:check
```

`db:deploy` menerapkan migration pada **database baru** tanpa mereset data. Jika database lama sudah memiliki tabel tetapi riwayat migration berbeda, jangan paksa migration atau menghapus volume; periksa dahulu dengan `npm run db:status`.

Untuk membuat empat akun **fiktif pengembangan** pada database lokal:

```powershell
$env:ALLOW_DEV_SEED = 'true'
$env:SEED_DEV_PASSWORD = '123qwerty'
npm run db:seed
Remove-Item Env:ALLOW_DEV_SEED, Env:SEED_DEV_PASSWORD
```

Seed aman diulang dan tidak mengganti kata sandi akun yang sudah ada. Akun awalnya:

| Peran | Email | Kata sandi jika seed baru dijalankan seperti di atas |
| --- | --- | --- |
| Admin Jurusan | `admin.dev@example.test` | `123qwerty` |
| Mahasiswa | `mahasiswa.dev@example.test` | `123qwerty` |
| Dosen | `dosen.dev@example.test` | `123qwerty` |
| Ketua Jurusan | `ketua.dev@example.test` | `123qwerty` |

Email `example.test` ini hanya untuk login dengan kata sandi. Untuk login Google, admin harus membuat pengguna dengan email Google asli pada menu **Pengguna**.

## 4. Jalankan aplikasi

```powershell
npm run dev -- -p 3004
```

Buka `http://localhost:3004/login`. Biarkan terminal itu terbuka. Untuk menghentikan aplikasi, tekan **Ctrl+C**. Jika memakai mode produksi lokal, jalankan `npm run build` lalu `npm run start -- -p 3004`; setelah mengubah variabel `NEXT_PUBLIC_*`, build ulang dan restart server.

## 5. Aktifkan login Google (opsional)

Google OAuth pada aplikasi ini memakai **NextAuth/Auth.js** dan pengguna di MySQL. **Firebase Authentication tidak perlu diaktifkan.** Anda dapat membuat OAuth Client baru, atau untuk pengujian memakai OAuth Client Smart Taruna yang Anda kelola.

1. Buka [Google Cloud Console](https://console.cloud.google.com/) dan pilih project Google Cloud yang memiliki OAuth Client tersebut. Project ini boleh berbeda dari project Firebase untuk notifikasi.
2. Buka **Google Auth Platform**. Lengkapi **Branding** dan **Audience**. Jika status aplikasi masih *Testing*, tambahkan email Google penguji ke daftar **Test users**.
3. Pada **Clients**, buat **OAuth Client ID** bertipe **Web application**, atau buka client Smart Taruna yang sudah ada. Tambahkan alamat berikut tanpa menghapus alamat Smart Taruna:

   - **Authorized JavaScript origins:** `http://localhost:3004`
   - **Authorized redirect URIs:** `http://localhost:3004/api/auth/callback/google`

4. Salin **Client ID** dan **Client Secret** ke `.env`:

   ```dotenv
   AUTH_GOOGLE_ID=isi-client-id
   AUTH_GOOGLE_SECRET=isi-client-secret
   ```

5. Restart aplikasi. Tombol **Masuk dengan Google** akan muncul di halaman login.
6. Login dahulu sebagai admin dengan akun seed. Buka **Pengguna**, buat pengguna aktif memakai **email Google yang sama persis**, dan tentukan role yang benar. Logout, kemudian coba tombol Google.

Jangan kirim Client Secret di chat atau commit `.env`. `redirect_uri_mismatch` berarti alamat callback yang didaftarkan di Google tidak sama persis dengan URL yang dipakai aplikasi; periksa skema `http`, `localhost`, port `3004`, dan path. Jika Google menolak penguji, periksa **Test users**. Jika kembali ke aplikasi tetapi akses ditolak, periksa email dan status pengguna di MySQL. [Rujukan Google OAuth](https://developers.google.com/identity/protocols/oauth2/web-server), [konfigurasi provider Auth.js](https://authjs.dev/getting-started/providers/google).

## 6. Siapkan Firebase Cloud Messaging (opsional)

Tidak perlu membeli domain atau mengaktifkan Firebase Hosting untuk **uji di browser pada laptop yang sama**. Browser memperlakukan `localhost` sebagai [konteks aman untuk service worker](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API). Untuk perangkat lain atau penggunaan publik, sediakan URL **HTTPS** yang dapat diakses perangkat tersebut. Firebase tidak menggantikan MySQL atau sistem login aplikasi.

1. Buka [Firebase Console](https://console.firebase.google.com/) dan buat project. Klik **Add app → Web (`</>`)**, beri nama aplikasi, lalu **Register app**. Firebase Hosting boleh dilewati.
2. Di **Project settings → General → Your apps**, salin konfigurasi Web App. Isi bagian ini pada `.env`:

   ```dotenv
   APP_BASE_URL=http://localhost:3004
   FIREBASE_PROJECT_ID=project-id-firebase
   NEXT_PUBLIC_FIREBASE_API_KEY=apiKey-dari-web-app
   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=authDomain-dari-web-app
   NEXT_PUBLIC_FIREBASE_PROJECT_ID=project-id-firebase
   NEXT_PUBLIC_FIREBASE_APP_ID=appId-dari-web-app
   NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=messagingSenderId-dari-web-app
   ```

3. Di **Project settings → Cloud Messaging → Web Push certificates**, klik **Generate key pair**. Salin **public key** ke `NEXT_PUBLIC_FIREBASE_VAPID_KEY` pada `.env`. Jangan salin private key VAPID.
4. Di **Project settings → Service accounts**, klik **Generate new private key**. File JSON yang diunduh adalah **rahasia server**. Buat folder `secrets` di project, pindahkan JSON ke `secrets/firebase-service-account.json`, lalu isi **path absolut sesuai laptop Anda** di `.env`:

   ```dotenv
   GOOGLE_APPLICATION_CREDENTIALS=D:/lokasi/project/manajemensurat/secrets/firebase-service-account.json
   NEXT_PUBLIC_FIREBASE_VAPID_KEY=public-key-dari-cloud-messaging
   ```

   Folder `secrets` diabaikan Git. Jangan membuka akses publik, mengunggah, atau membagikan isi JSON itu. Pastikan `FIREBASE_PROJECT_ID` sama dengan `NEXT_PUBLIC_FIREBASE_PROJECT_ID` dan project ID dalam JSON.

5. Restart aplikasi. Buka **terminal kedua** pada folder project dan jalankan:

   ```powershell
   npm run push:worker
   ```

   Biarkan **kedua terminal** terbuka. Pekerja ini mencoba ulang antrean push yang belum terkirim. [Rujukan FCM Web](https://firebase.google.com/docs/cloud-messaging/web/get-started), [service account Firebase Admin](https://firebase.google.com/docs/admin/setup).

## 7. Uji web push dengan dua profil browser

1. Di **profil browser A**, login sebagai admin melalui `http://localhost:3004`. Klik **Aktifkan notifikasi browser** di sidebar dan pilih **Izinkan** saat browser meminta izin. Tunggu sampai tertulis **Notifikasi browser aktif**. Biarkan admin tetap login.
2. Di **profil browser B** atau browser lain, login sebagai mahasiswa. Buat **pengajuan baru** dan kirim. Admin seharusnya menerima pemberitahuan browser tentang pengajuan yang menunggu verifikasi. Klik pemberitahuan untuk membuka detailnya.
3. Untuk arah sebaliknya, aktifkan notifikasi pada profil mahasiswa. Di profil admin, minta perbaikan pada pengajuan itu; mahasiswa seharusnya mendapat pemberitahuan.

Jangan menggunakan dua tab dari **profil browser yang sama** untuk dua akun: cookie login dan registrasi perangkat akan saling menggantikan. Jangan logout dari profil yang sedang dipakai menerima push. Jika push belum terlihat, cek izin notifikasi situs dan sistem operasi, tulisan **Notifikasi browser aktif**, apakah `npm run push:worker` masih berjalan, serta apakah URL yang dibuka benar-benar `localhost:3004`. Firebase menerima permintaan kirim tidak menjamin sistem operasi menampilkan pop-up. **Badge notifikasi dalam aplikasi berbeda dari pop-up web push**.

## 8. Pemeriksaan dan pemindahan laptop

Perintah pemeriksaan source code:

```powershell
npm run db:validate
npm run lint
npm run typecheck
npm run build
```

Pada laptop baru, ulangi langkah 1–6. Clone repository **tidak memindahkan isi MySQL, file surat privat, `.env`, atau service account JSON**. Jika hanya ingin mulai dari data demo, jalankan migration dan seed pada database baru. Jika ingin memindahkan data lama, siapkan backup MySQL dan folder `private-uploads`, lalu pulihkan keduanya secara berpasangan. Jangan memakai `docker compose down -v` jika data MySQL masih diperlukan; opsi `-v` menghapus volume database.

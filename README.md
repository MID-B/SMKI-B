# Andima SMKI

Login, Register, Profile, Dashboard SMKI, Account Maintains, dan Log Activity dengan Login History.
Halaman MID dan landing page tidak disertakan.

## Menjalankan

1. Jalankan `npm ci`.
2. Buat `.env.local` dengan konfigurasi project Supabase yang sama:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```

Untuk terjemahan otomatis, tambahkan `AZURE_TRANSLATOR_KEY` dan `AZURE_TRANSLATOR_REGION` yang sudah digunakan aplikasi asal.
Key server jangan memakai awalan `NEXT_PUBLIC_`.
Jangan commit `.env.local`.

3. Jalankan `npm run dev`, lalu buka `http://localhost:3000/login`.
4. Untuk cek sebelum deploy: `npm run test:access` dan `npm run build`.

## Akses

- Login hanya untuk profil aktif di `b2_register` dengan departemen dan posisi Information Technology. Akun direktur atau posisi lain tetap ditolak meskipun departemennya IT.
- Pemeriksaan menggunakan profil database setelah autentikasi, bukan nama/email atau metadata pengguna.
- Halaman SMKI/Profile dan API pendukung juga memeriksa akses di server.
- Akun non-IT ditolak dengan pesan yang jelas. Hak kelola akun tetap mengikuti RLS Supabase yang sudah ada.
- Register tetap menggunakan alur pembuatan akun yang ada. Setelah selesai, pengguna kembali ke Login dan tetap harus lolos pemeriksaan Tim IT.
- Logout mengakhiri sesi dan kembali ke Login.

## Deploy terpisah

Hubungkan Vercel ke repo `MID-B/SMKI-B`, branch `main`, lalu isi environment yang diperlukan di Vercel dan deploy.
Untuk alur email yang memakai callback/redirect, daftarkan URL deployment SMKI di konfigurasi Auth Supabase sesuai alur yang digunakan.
Repo ini masih memakai Supabase; tidak menjalankan migrasi, mengubah tabel, trigger, atau aturan database.

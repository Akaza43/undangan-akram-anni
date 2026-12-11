# Undangan Pernikahan Digital — Akram & Anni

Website undangan pernikahan adat Bugis (React + Vite), siap di-upload ke **Vercel**.

## Alamat penting

| Halaman | Alamat |
| --- | --- |
| Undangan untuk tamu | `https://ALAMAT-ANDA.vercel.app/?to=Nama%20Tamu` |
| Panel admin | Alamat rahasia — disimpan pemilik undangan, **sengaja tidak ditulis di sini** (wajib PIN) |

## Menjalankan di komputer sendiri (opsional)

```bash
npm install
npm run dev
```

Lalu buka `http://localhost:3000`.

## Upload ke Vercel

1. Buka <https://vercel.com>, masuk (Sign Up / Log In).
2. Pilih **Add New… → Project**.
3. Upload folder ini (lewat GitHub, atau perintah `npx vercel` dari folder ini).
4. Vercel otomatis mengenali pengaturan dari `vercel.json` — langsung tekan **Deploy**.
5. (Opsional) Untuk fitur “Baca Foto Tulisan Tangan” & “Suara”, isi
   **Settings → Environment Variables → `GEMINI_API_KEY`**, lalu **Redeploy**.

## Mengamankan Admin (wajib, sekali saja)

PIN admin sekarang diperiksa oleh Firebase, bukan disimpan di dalam website, sehingga tidak
bisa diintip. Lakukan langkah ini sekali di <https://console.firebase.google.com>, proyek
**undangan-pernikahan-9b626**:

1. **Aktifkan login:** menu **Authentication** → **Get started** (jika muncul) → tab
   **Sign-in method** → pilih **Email/Password** → nyalakan sakelar pertama → **Save**.
2. **Buat akun admin:** tab **Users** → **Add user**
   - Email: `admin-akram-anni@example.com` (bukan email sungguhan, ketik persis seperti ini)
   - Password: **PIN baru pilihan Anda**, hanya angka, 6–12 angka (disarankan 8 angka atau lebih).
     Jangan pakai PIN lama 101020.
3. **Tutup pendaftaran akun baru:** tab **Settings** → **User actions** → hilangkan centang
   **Enable create (sign-up)** → **Save**.
4. **Pasang aturan database:** menu **Firestore Database** → tab **Rules** → hapus semua isinya,
   tempel seluruh isi file `firestore.rules` dari folder ini → **Publish**.

Firebase **Storage tidak dipakai** (butuh paket berbayar Blaze). Upload foto & video dari admin
memakai Vercel Blob yang gratis — lihat bagian berikut.

Setelah itu, buka alamat admin rahasia Anda, masukkan PIN baru, lalu tekan **Buka**.
(Alamat lama `/admin` sudah tidak dipakai. Cara mengganti alamat rahasia ada di `src/adminRoute.ts`.)

**Lupa PIN atau ingin menggantinya?** Buka **Authentication → Users**, klik titik tiga di
baris akun admin → **Delete account**, lalu buat ulang seperti langkah 2 dengan PIN baru.
(Jangan pilih "Reset password": emailnya bukan sungguhan, jadi emailnya tidak akan sampai.)

## Mengaktifkan Upload Foto & Video (gratis, sekali saja)

Undangan tetap tampil normal tanpa langkah ini. Langkah ini hanya diperlukan agar tombol
upload foto/video di halaman admin bisa dipakai. Lakukan **setelah** website sudah di-upload ke Vercel.

1. Buka <https://vercel.com> → klik proyek undangan Anda.
2. Buka tab **Storage** → **Create Database** (atau **Create**) → pilih **Blob** → **Continue**.
3. Beri nama, misalnya `undangan-media`. Jika ditanya jenis akses, pilih **Public**
   (supaya tamu bisa melihat foto/video) → **Create**.
4. Jika ditanya proyek mana yang disambungkan, pilih proyek undangan ini → centang semua
   (Production, Preview, Development) → **Connect**.
5. Buka tab **Deployments** → titik tiga di deployment paling atas → **Redeploy**.

Selesai. Di admin, tombol **Cek Kesiapan** akan menunjukkan "Database & penyimpanan foto/video aktif ✓".

**Kuota gratis Vercel Blob:** 1 GB penyimpanan dan 10 GB unduhan tamu per bulan. Vercel **tidak
pernah menagih** di paket gratis — jika kuota habis, foto/video yang di-upload lewat admin berhenti
tampil sampai bulan berikutnya. Supaya aman: video pembuka berukuran besar sebaiknya diganti lewat
folder website (lihat "Mengganti video pembuka"), bukan lewat admin.

## Mengganti video pembuka

Ganti file `public/intro-bugis.mp4` dengan video baru bernama sama, lalu buat ulang
gambar pratinjaunya `public/intro-poster.webp` (bingkai pertama video), atau upload lewat
**Admin → 3. Ganti Foto Full**. Format terbaik: MP4 (H.264), 1080×1920, 30 fps, ±4–6 Mbps.

## Struktur singkat

- `src/` — semua tampilan undangan & panel admin
- `public/` — video, musik, gambar latar
- `api/` — fungsi server kecil: fitur AI dan upload foto/video (hanya bisa dipakai admin yang sudah login)
- `firestore.rules` — aturan keamanan database untuk ditempel di Firebase Console
- `server.ts` — server lokal untuk `npm run dev`

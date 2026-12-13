# Undangan Pernikahan Akram & Anni

Undangan digital adat Bugis (React, TypeScript, Vite, Tailwind CSS, Firebase Firestore).

| Alamat | Untuk |
| --- | --- |
| `/` | Halaman tamu |
| `/?to=Nama%20Tamu` | Halaman tamu dengan nama penerima |
| `/admin` | Panel Admin (masuk dengan PIN) |

## Menjalankan di komputer

Butuh Node.js 22.12 atau lebih baru.

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`. Untuk fitur Scan Foto, salin `.env.example` menjadi `.env` lalu isi `GEMINI_API_KEY`.

## Pemeriksaan

```bash
npm run lint
npm run build
```

## Publikasi ke Vercel

1. Impor folder ini sebagai proyek baru di Vercel. `vercel.json` sudah mengatur build, rute `/admin`, dan cache.
2. Tambahkan `GEMINI_API_KEY` di Environment Variables.
3. Deploy.

Folder `api/` berjalan sebagai Vercel Functions (Scan Foto dan Kirim WA). Di komputer, `server.ts` menjalankan fungsi yang sama.

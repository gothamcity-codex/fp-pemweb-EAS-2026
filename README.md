# SIM-TU

Sistem peminjaman ruangan dan inventaris TU Departemen Teknologi Informasi ITS untuk proyek akhir Pemrograman Web (ET234305).

Dashboard menampilkan jumlah peminjaman berdasarkan status dan jenis. Saat peminjaman disetujui, sistem memeriksa bentrok jadwal ruangan dan ketersediaan alat. Stok alat berkurang sampai alat dikembalikan.

Backend menggunakan Express, Prisma, dan PostgreSQL (Neon). Frontend menggunakan React, Vite, dan Tailwind CSS.

[Dokumentasi API](docs/API.md) · [ERD](docs/ERD.mmd)

## Menjalankan secara lokal

Gunakan Node.js 24 dan npm. Jalankan perintah berikut di PowerShell dari folder utama proyek.

### Backend

```powershell
cd backend
npm ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

Di `backend/.env`, isi `DATABASE_URL` dengan URL pooled dan `DIRECT_URL` dengan URL direct dari database dan branch Neon yang sama. Gunakan port `3000`.

```powershell
npm run db:generate
```

Jika memakai database baru yang masih kosong, jalankan `npm run db:migrate` lalu `npm run db:seed` untuk mengisi data contoh.

```powershell
npm run dev
```

### Frontend

Buka terminal kedua dari folder utama proyek.

```powershell
cd frontend
npm ci
npm run dev
```

Buka [dashboard](http://127.0.0.1:5173) atau alamat yang ditampilkan Vite.

## Pengujian

Jalankan `npm test` dari folder `backend` untuk unit test tanpa koneksi database.

Untuk tes integrasi, arahkan kedua URL di `.env` ke **database uji terpisah** karena tes membuat dan menghapus data. Jalankan dari folder `backend`.

```powershell
npm run db:migrate
$env:SIMTU_TEST_DB = '1'
try { npm run test:db } finally { Remove-Item Env:SIMTU_TEST_DB }
```

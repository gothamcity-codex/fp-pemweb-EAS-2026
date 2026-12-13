# SIM-TU

Sistem peminjaman ruangan dan inventaris TU Departemen Teknologi Informasi ITS. Proyek akhir Pemrograman Web ET234305, semester 3.

Versi Anggota 1 menyediakan dashboard dan API perubahan status. Dashboard diperbarui setiap 5 detik. Aplikasi belum memiliki autentikasi dan hanya ditujukan untuk simulasi lokal.

## Teknologi

Backend memakai Node.js, Express, Prisma 6.19.3 dan PostgreSQL di Neon. Frontend memakai React, React Router, Vite dan Tailwind CSS. Gunakan npm dan Node.js 24.11.1 untuk mengikuti lingkungan pengujian.

## Menjalankan aplikasi

Buka PowerShell dari folder SIM-TU.

```powershell
cd backend
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

Isi `DATABASE_URL` dengan URL pooled dan `DIRECT_URL` dengan URL direct untuk branch dan database Neon yang sama. Pertahankan parameter SSL dan `PORT=3000`. Simpan kredensial hanya di `backend/.env`.

```powershell
npm ci
npm run db:validate
npm run db:generate
npm test
```

Untuk database pengembangan baru yang kosong, jalankan `npm run db:migrate` lalu `npm run db:seed` dari backend. Lewati langkah ini jika memakai database kelompok yang sudah disiapkan.

Jalankan `npm run dev` dari backend. Di terminal kedua dari folder SIM-TU, jalankan

```powershell
cd frontend
npm ci
npm run build
npm run dev
```

Buka [dashboard](http://127.0.0.1:5173) atau alamat yang ditampilkan Vite. Proxy Vite meneruskan `/api` ke port 3000. Periksa [koneksi database](http://127.0.0.1:3000/api/health) dan [rekap JSON](http://127.0.0.1:3000/api/dashboard).

## Pembagian tugas

| Anggota | Lingkup | Tahap |
| --- | --- | --- |
| 1 | Database, migrasi, seed, ERD, fondasi Express dan React, transaksi status, dashboard API dan UI, unit test | Tersedia |
| 2 | Daftar dan detail, pencarian, filter, pengurutan, paginasi, dropdown master dan tombol status | Berikutnya |
| 3 | CRUD pengajuan dan data master, formulir, uji E2E, tangkapan layar dan README akhir | Berikutnya |

Lihat [kontrak API](docs/API.md) dan [ERD](docs/ERD.mmd). Persetujuan memeriksa jadwal ruangan pada tanggal yang sama dan mengurangi stok alat sampai pengembalian. Penolakan memerlukan alasan dan tidak mengubah stok. Perubahan status, stok dan log dilakukan dalam satu transaksi.

## Pengujian

`npm test` di backend memakai database tiruan. Untuk uji transaksi bersamaan dan rollback di PostgreSQL, gunakan **database uji terpisah** karena tes menulis dan menghapus data uji. Arahkan kedua URL backend ke database uji, jalankan `npm run db:migrate`, lalu jalankan dari backend

```powershell
$env:SIMTU_TEST_DB = '1'
try { npm run test:db } finally { Remove-Item Env:SIMTU_TEST_DB }
```

Kembalikan konfigurasi lokal setelah pengujian. Setelah daftar tersedia, bandingkan `pagination.total` dengan `data.total` dashboard untuk filter yang sama di semua halaman.

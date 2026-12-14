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

## Analisis masalah

Pencatatan peminjaman ruangan dan alat TU memerlukan satu sumber data agar jadwal tidak bentrok, stok tidak berkurang dua kali, dan perubahan status dapat ditelusuri. SIM-TU menghubungkan formulir, verifikasi transaksi, pengelolaan inventaris, dan dashboard dengan database yang sama.

## ERD ringkas

```mermaid
erDiagram
    RUANGAN o|--o{ PEMINJAMAN : digunakan
    PEMINJAMAN ||--o{ DETAIL_PEMINJAMAN : memiliki
    ALAT ||--o{ DETAIL_PEMINJAMAN : dipinjam
    ALAT ||--o{ ALAT_KATEGORI : memiliki
    KATEGORI ||--o{ ALAT_KATEGORI : mengelompokkan
    PEMINJAMAN ||--o{ LOG_AKTIVITAS : dicatat
```

ERD lengkap tersedia di [docs/ERD.mmd](docs/ERD.mmd).

## Pembagian kontribusi

| Anggota | Kontribusi |
|---|---|
| 1 | Schema Prisma, migrasi, seed, transaksi status, log dan dashboard |
| 2 | API pencarian/filter/pagination/dropdown, daftar dan detail peminjaman, routing awal |
| 3 | CRUD inventaris, formulir dinamis, edit/hapus pengajuan DIAJUKAN, pengujian dan dokumentasi; penyelarasan search daftar/dashboard |

Isi nama dan NRP anggota sesuai identitas kelompok sebelum pengumpulan.

## Fitur anggota 3

- `/inventaris`: tambah, baca, edit, hapus ruangan, alat dan kategori; relasi kategori jamak, stok tersedia otomatis.
- `/peminjaman/baru`: formulir pengajuan ruangan saja, alat saja, atau keduanya.
- `/peminjaman/:id/edit`: edit pengajuan; detail menyediakan aksi hapus untuk status DIAJUKAN.
- API POST/PUT/DELETE mengikuti `docs/API.md`; validasi input, transaksi Serializable, konflik HTTP 409, dan kode pengajuan unik. Kategori yang masih digunakan alat tidak dapat dihapus sebelum relasinya dilepas.

## Bukti pengujian

Pengujian dilakukan pada 15 Desember 2026 menggunakan aplikasi lokal yang terhubung dengan database PostgreSQL Neon.

### Hasil pengujian teknis

| Pengujian | Hasil |
|---|---|
| Unit testing | 28 lulus, 0 gagal |
| Production build frontend | Berhasil |
| Koneksi backend dan database | Berhasil |
| CRUD Ruangan | 4/4 lulus |
| CRUD Alat TU | 4/4 lulus |
| CRUD Kategori | 4/4 lulus |
| Relasi many-to-many | Lulus |
| Formulir pengajuan dinamis | Lulus |
| Edit dan hapus pengajuan | Lulus |
| Validasi urutan jam | Lulus |

### Skenario pengujian wajib

| Skenario | Hasil aktual | Status |
|---|---|---|
| Positive case | Stok berubah dari 8 menjadi 6, kemudian kembali menjadi 8 | PASS |
| Stok tidak mencukupi | Persetujuan gagal, stok tetap 8 | PASS |
| Rollback transaksi | Stok proyektor tetap 8 dan kabel HDMI tetap 2 | PASS |
| Bentrok jadwal ruangan | Persetujuan gagal dan stok tidak berubah | PASS |
| Persetujuan ganda | Persetujuan kedua ditolak, stok hanya berkurang sekali | PASS |
| Dashboard dan pagination | Dashboard 7 data, pagination 5 + 2 data | PASS |

### Positive Case

Pengajuan berhasil disetujui dan dikembalikan dengan perubahan stok yang konsisten.

![Pengajuan berhasil disetujui](docs/screenshots/11b-positive-disetujui.png)

![Pengembalian berhasil](docs/screenshots/11c-positive-dikembalikan.png)

### Negative Case

Sistem berhasil mencegah persetujuan ketika stok tidak mencukupi, jadwal ruangan bertabrakan, atau pengajuan sudah disetujui sebelumnya.

![Rollback transaksi](docs/screenshots/13c-rollback-gagal.png)

![Bentrok jadwal](docs/screenshots/14c-bentrok-jadwal.png)

![Persetujuan ganda ditolak](docs/screenshots/16b-persetujuan-ganda-gagal.png)

### Dashboard dan Pagination

Dashboard menghitung seluruh data yang memenuhi filter tanpa dibatasi pagination.

![Dashboard terfilter](docs/screenshots/19b-dashboard-filter.png)

![Pagination halaman pertama](docs/screenshots/19c-pagination-halaman-1.png)

![Pagination halaman kedua](docs/screenshots/19d-pagination-halaman-2.png)

### Dokumentasi lengkap

- [Indeks 49 screenshot pengujian](docs/screenshots/README.md)
- [Dokumentasi pengujian Anggota 3](docs/PENGUJIAN-ANGGOTA-3.md)
- [Hasil unit testing](docs/UNIT-TEST-RESULT.txt)
- [Dokumentasi API](docs/API.md)
- [Entity Relationship Diagram](docs/ERD.mmd)

## Catatan keamanan dan keterbatasan

- File `.env` tidak dilacak oleh Git.
- Kredensial database tidak boleh dipublikasikan.
- Audit dependency frontend menemukan 1 moderate dan 1 high severity vulnerability.
- Audit dependency backend menemukan 4 high severity vulnerabilities.
- Pembaruan dependency mayor ditunda untuk menjaga kompatibilitas dan memerlukan koordinasi kelompok.
- Unit testing menggunakan database tiruan. Pengujian manual melalui browser menggunakan database Neon.
- Pengujian integrasi otomatis `test:db` pada database uji terpisah belum dijalankan.

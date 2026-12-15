# SIM-TU

Sistem informasi manajemen peminjaman ruangan dan inventaris Tata Usaha (TU) Departemen Teknologi Informasi ITS untuk Proyek Akhir Pemrograman Web (ET234305).

Dashboard menampilkan jumlah peminjaman berdasarkan status dan jenis. Saat peminjaman disetujui, sistem memeriksa bentrok jadwal ruangan dan ketersediaan alat secara transaksional. Stok alat berkurang otomatis hingga peminjaman berstatus dikembalikan.

Backend menggunakan Express, Prisma, dan PostgreSQL (Neon). Frontend menggunakan React, Vite, dan Tailwind CSS.

[Dokumentasi API](docs/API.md) · [ERD](docs/ERD.mmd)

---

## 1. Latar Belakang

### Permasalahan
Pencatatan peminjaman ruangan dan peralatan inventaris di lingkungan TU Departemen Teknologi Informasi memerlukan satu sumber data terpusat. Tanpa sistem yang terintegrasi, proses pengajuan dan verifikasi rentan mengalami:
* **Bentrok jadwal ruangan** pada waktu pemakaian yang beririsan.
* **Selisih atau pengurangan stok ganda** akibat pemrosesan persetujuan yang tidak transaksional.
* **Sulitnya penelusuran riwayat perubahan status** dan rekapitulasi data peminjaman secara cepat.

### Solusi
SIM-TU menghubungkan formulir pengajuan, pencarian dan pemantauan transaksi, verifikasi status, pengelolaan master inventaris, serta ringkasan dashboard dalam satu basis data relasional yang sama:
* **Validasi Otomatis & Transaksional:** Pengecekan bentrok jadwal ruangan dan ketersediaan stok alat dilakukan dalam transaksi database (`Serializable`) saat pengajuan disetujui.
* **Pelacakan Status & Riwayat:** Setiap perubahan status pengajuan (`DIAJUKAN`, `DISETUJUI`, `DITOLAK`, `DIKEMBALIKAN`) tercatat otomatis pada log aktivitas.
* **Satu Pintu Layanan:** Mahasiswa/pemohon dapat mengajukan peminjaman ruangan, alat, maupun keduanya sekaligus, sementara staf TU mengelola validasi dan stok inventaris dari antarmuka yang sama.

---

## 2. Fitur Utama

* **Dashboard Ringkasan (`/`):** Menampilkan statistik jumlah peminjaman berdasarkan status dan jenis peminjaman secara *real-time* mengikuti filter aktif.
* **Pengajuan & Pengelolaan Peminjaman (`/peminjaman/baru`, `/peminjaman/:id/edit`):** Formulir dinamis untuk mengajukan peminjaman ruangan saja, alat saja, atau keduanya, dilengkapi fitur ubah dan hapus pengajuan selama berstatus `DIAJUKAN`.
* **Daftar & Filter Peminjaman (`/peminjaman`):** Pencarian berdasarkan kode, nama pemohon, NRP, atau keperluan; filter multi-parameter (status, jenis peminjaman, kategori alat); pengurutan data (*sorting*); serta navigasi halaman (*pagination*).
* **Detail Peminjaman & Validasi Status (`/peminjaman/:id`):** Menampilkan rincian pemohon, ruangan dan daftar alat yang dipinjam, riwayat `LOG_AKTIVITAS`, serta aksi verifikasi status (`Setujui`, `Tolak`, `Konfirmasi Pengembalian`) dengan pengecekan bentrok jadwal dan stok.
* **Manajemen Data Master Inventaris (`/inventaris`):** CRUD data ruangan, alat, dan kategori dengan dukungan relasi kategori jamak (*many-to-many*) dan perhitungan stok tersedia otomatis.

---

## 3. ERD Ringkas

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

---

## 4. Pembagian Kontribusi

| Anggota | NRP | Nama | Kontribusi |
|---|---|---|---|
| **Anggota 1** | `5027251086` | Muhammad Razzan Azizi | Schema Prisma, migrasi, seed, transaksi status (validasi stok & bentrok jadwal), log aktivitas, dan dashboard |
| **Anggota 2** | `5027251095` | Nur Rizki Syahbana | API pencarian/filter/pagination/dropdown, halaman daftar dan detail peminjaman, komponen UI pendukung, serta routing awal |
| **Anggota 3** | `5027251100` | Farrel Athasyah Enrizy | CRUD inventaris, formulir pengajuan dinamis, edit/hapus pengajuan `DIAJUKAN`, pengujian (unit & integrasi), dokumentasi, serta penyelarasan pencarian daftar/dashboard |

---

## 5. Menjalankan Secara Lokal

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

---

## 6. Pengujian

Jalankan `npm test` dari folder `backend` untuk unit test tanpa koneksi database.

Untuk tes integrasi, arahkan kedua URL di `.env` ke **database uji terpisah** karena tes membuat dan menghapus data. Jalankan dari folder `backend`.

```powershell
npm run db:migrate
$env:SIMTU_TEST_DB = '1'
try { npm run test:db } finally { Remove-Item Env:SIMTU_TEST_DB }
```

### Rincian Fitur Anggota 3

* `/inventaris`: tambah, baca, edit, hapus ruangan, alat dan kategori; relasi kategori jamak, stok tersedia otomatis.
* `/peminjaman/baru`: formulir pengajuan ruangan saja, alat saja, atau keduanya.
* `/peminjaman/:id/edit`: edit pengajuan; detail menyediakan aksi hapus untuk status `DIAJUKAN`.
* API `POST`/`PUT`/`DELETE` mengikuti `docs/API.md`; validasi input, transaksi `Serializable`, konflik HTTP 409, dan kode pengajuan unik. Kategori yang masih digunakan alat tidak dapat dihapus sebelum relasinya dilepas.

### Bukti Pengujian

Pengujian dilakukan pada 15 Desember 2026 menggunakan aplikasi lokal yang terhubung dengan database PostgreSQL Neon.

#### Hasil Pengujian Teknis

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

#### Skenario Pengujian Wajib

| Skenario | Hasil aktual | Status |
|---|---|---|
| Positive case | Stok berubah dari 8 menjadi 6, kemudian kembali menjadi 8 | PASS |
| Stok tidak mencukupi | Persetujuan gagal, stok tetap 8 | PASS |
| Rollback transaksi | Stok proyektor tetap 8 dan kabel HDMI tetap 2 | PASS |
| Bentrok jadwal ruangan | Persetujuan gagal dan stok tidak berubah | PASS |
| Persetujuan ganda | Persetujuan kedua ditolak, stok hanya berkurang sekali | PASS |
| Dashboard dan pagination | Dashboard 7 data, pagination 5 + 2 data | PASS |

#### Positive Case

Pengajuan berhasil disetujui dan dikembalikan dengan perubahan stok yang konsisten.

![Pengajuan berhasil disetujui](docs/screenshots/11b-positive-disetujui.png)

![Pengembalian berhasil](docs/screenshots/11c-positive-dikembalikan.png)

#### Negative Case

Sistem berhasil mencegah persetujuan ketika stok tidak mencukupi, jadwal ruangan bertabrakan, atau pengajuan sudah disetujui sebelumnya.

![Rollback transaksi](docs/screenshots/13c-rollback-gagal.png)

![Bentrok jadwal](docs/screenshots/14c-bentrok-jadwal.png)

![Persetujuan ganda ditolak](docs/screenshots/16b-persetujuan-ganda-gagal.png)

#### Dashboard dan Pagination

Dashboard menghitung seluruh data yang memenuhi filter tanpa dibatasi pagination.

![Dashboard terfilter](docs/screenshots/19b-dashboard-filter.png)

![Pagination halaman pertama](docs/screenshots/19c-pagination-halaman-1.png)

![Pagination halaman kedua](docs/screenshots/19d-pagination-halaman-2.png)

#### Dokumentasi Lengkap

* [Indeks 49 screenshot pengujian](docs/screenshots/README.md)
* [Dokumentasi pengujian Anggota 3](docs/PENGUJIAN-ANGGOTA-3.md)
* [Hasil unit testing](docs/UNIT-TEST-RESULT.txt)
* [Dokumentasi API](docs/API.md)
* [Entity Relationship Diagram](docs/ERD.mmd)

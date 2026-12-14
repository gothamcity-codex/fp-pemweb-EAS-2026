# Laporan Pengujian SIM-TU — Anggota 3

## 1. Lingkungan Pengujian

- Tanggal: 15 Desember 2026
- Sistem operasi: Windows 11
- Node.js: v24.16.0
- npm: 11.13.0
- Backend: Express dan Prisma
- Frontend: React, Vite, dan Tailwind CSS
- Database: PostgreSQL Neon
- Browser: Opera
- Backend URL: http://127.0.0.1:3000
- Frontend URL: http://localhost:5173

## 2. Pengujian Teknis

| Pengujian | Hasil | Status |
|---|---|---|
| Unit testing | 28 lulus, 0 gagal | PASS |
| Koneksi database | Backend dan database terhubung | PASS |
| Production build | Berhasil dalam 2,27 detik | PASS |
| Perlindungan .env | Tidak dilacak Git | PASS |

## 3. Pengujian CRUD Inventaris

| Entitas | Create | Read | Update | Delete |
|---|---|---|---|---|
| Ruangan | PASS | PASS | PASS | PASS |
| Alat TU | PASS | PASS | PASS | PASS |
| Kategori | PASS | PASS | PASS | PASS |

Total: 12 dari 12 fungsi CRUD lulus.

Relasi many-to-many berhasil diuji dengan menghubungkan satu alat ke dua kategori.

Bukti: [CRUD Inventaris](screenshots/README.md).

## 4. Pengujian Formulir

| Skenario | Status |
|---|---|
| Peminjaman ruangan saja | PASS |
| Peminjaman alat saja | PASS |
| Peminjaman ruangan dan alat | PASS |
| Tambah baris alat dinamis | PASS |
| Hapus baris alat dinamis | PASS |
| Edit pengajuan | PASS |
| Hapus pengajuan | PASS |
| Validasi urutan jam | PASS |

![Formulir dinamis](screenshots/10b-tambah-baris-alat.png)

![Validasi jam](screenshots/15-validasi-jam.png)

## 5. Positive Case

Peminjaman dua unit Proyektor Pengujian Revisi berhasil melalui seluruh tahapan transaksi.

| Tahapan | Status | Stok tersedia |
|---|---|---|
| Pengajuan dibuat | DIAJUKAN | 8 |
| Persetujuan | DISETUJUI | 6 |
| Pengembalian | DIKEMBALIKAN | 8 |

Log AJUKAN, SETUJUI, dan KEMBALIKAN tercatat dengan benar.

**Hasil: PASS**

![Persetujuan](screenshots/11b-positive-disetujui.png)

![Pengembalian](screenshots/11c-positive-dikembalikan.png)

## 6. Negative Case

### 6.1 Stok Tidak Mencukupi

Pengajuan meminta 10 unit proyektor, sedangkan stok tersedia hanya 8 unit.

Persetujuan gagal, status tetap DIAJUKAN, dan stok tidak berubah.

**Hasil: PASS**

![Stok tidak mencukupi](screenshots/12b-negative-stok-gagal.png)

### 6.2 Rollback Transaksi

| Alat | Diminta | Stok sebelum | Stok sesudah |
|---|---|---|---|
| Proyektor Pengujian Revisi | 2 | 8 | 8 |
| Kabel HDMI Pengujian | 3 | 2 | 2 |

Persetujuan gagal karena stok kabel tidak mencukupi. Kedua stok tetap sama dan tidak ada log persetujuan baru.

**Hasil: PASS**

![Rollback transaksi](screenshots/13c-rollback-gagal.png)

### 6.3 Bentrok Jadwal Ruangan

Dua pengajuan menggunakan Ruang Uji Bentrok pada tanggal 16 Desember 2026.

- Pengajuan pertama: 08.00–10.00.
- Pengajuan kedua: 09.00–11.00.

Persetujuan kedua gagal karena jadwal bertabrakan. Stok alat tidak berubah.

**Hasil: PASS**

![Bentrok jadwal](screenshots/14c-bentrok-jadwal.png)

### 6.4 Pencegahan Persetujuan Ganda

Pengujian dilakukan menggunakan dua tab browser pada pengajuan yang sama.

- Persetujuan pertama berhasil.
- Persetujuan kedua ditolak oleh backend.
- Stok berkurang dari 8 menjadi 6, bukan 4.
- Hanya terdapat satu log SETUJUI.
- Setelah pengembalian, stok kembali menjadi 8.

**Hasil: PASS**

![Persetujuan ganda ditolak](screenshots/16b-persetujuan-ganda-gagal.png)

![Verifikasi setelah refresh](screenshots/16c-persetujuan-ganda-verifikasi.png)

## 7. Dashboard dan Pagination

### Tanpa Filter

| Indikator | Jumlah |
|---|---|
| Total pengajuan | 18 |
| Diajukan | 6 |
| Disetujui | 3 |
| Ditolak | 2 |
| Dikembalikan | 7 |

### Filter DIKEMBALIKAN

| Jenis peminjaman | Dashboard | Pagination |
|---|---|---|
| Ruangan saja | 2 | 2 |
| Alat saja | 2 | 2 |
| Ruangan dan alat | 3 | 3 |
| Total | 7 | 7 |

Pagination menampilkan 5 data pada halaman pertama dan 2 data pada halaman kedua.

Dashboard terbukti menghitung seluruh data yang memenuhi filter, bukan hanya halaman pertama.

**Hasil: PASS**

![Dashboard](screenshots/19b-dashboard-filter.png)

![Halaman pertama](screenshots/19c-pagination-halaman-1.png)

![Halaman kedua](screenshots/19d-pagination-halaman-2.png)

## 8. Audit Keamanan

| Komponen | Moderate | High |
|---|---|---|
| Frontend | 1 | 1 |
| Backend | 0 | 4 |
| Total | 1 | 5 |

Dependency yang teridentifikasi meliputi React Router, deepmerge-ts, dan effect melalui dependency Prisma.

Pembaruan mayor tidak dilakukan secara paksa karena berpotensi menyebabkan ketidakcocokan dengan implementasi anggota lain. Perbaikan memerlukan koordinasi kelompok dan pengujian regresi.

File .env tidak dilacak Git. Kredensial database yang pernah terpapar perlu dirotasi oleh pemilik database.

## 9. Keterbatasan Pengujian

- Unit testing menggunakan database tiruan.
- Pengujian manual dilakukan menggunakan database Neon yang terhubung dengan aplikasi lokal.
- Pengujian integrasi otomatis test:db pada database uji terpisah belum dijalankan.
- Pengujian keamanan menyeluruh belum dilakukan.
- Beberapa skenario tambahan seperti kode master duplikat, penghapusan kategori yang masih digunakan, dan perubahan stok di bawah jumlah yang sedang dipinjam belum diverifikasi melalui browser.

## 10. Kesimpulan

Seluruh skenario pengujian wajib EAS yang dijalankan berhasil, meliputi positive case, negative case, rollback transaksi, pencegahan persetujuan ganda, serta kesesuaian dashboard dengan pagination.

Implementasi CRUD inventaris dan formulir pengajuan dinamis berhasil diuji melalui antarmuka. Aplikasi juga berhasil dikompilasi untuk production.

## 11. Lampiran

- [49 Screenshot Pengujian](screenshots/README.md)
- [Hasil Unit Testing](UNIT-TEST-RESULT.txt)
- [Dokumentasi API](API.md)
- [ERD](ERD.mmd)
- [README Utama](../README.md)

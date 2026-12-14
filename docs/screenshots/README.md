# Bukti pengujian aktual SIM-TU — Anggota 3

Screenshot asli pengujian lokal 15 Desember 2026 WIB, dengan pemotongan area browser/desktop dan penyensoran NRP untuk publikasi. Nama file disusun sesuai tahapan pengujian. Tidak ada data hasil uji yang dibuat ulang.

| File | Keterangan |
|---|---|
| [00a-backend-health.png](00a-backend-health.png) | Backend dan database terhubung |
| [00b-dashboard-awal.png](00b-dashboard-awal.png) | Dashboard awal: 15 pengajuan |
| [00c-read-ruangan.png](00c-read-ruangan.png) | Daftar ruangan awal |
| [01-create-ruangan.png](01-create-ruangan.png) | TEST-R301 dibuat |
| [02-update-ruangan.png](02-update-ruangan.png) | Nama, kapasitas 45 dan lokasi diperbarui |
| [03-delete-ruangan.png](03-delete-ruangan.png) | TEST-R301 berhasil dihapus |
| [04-create-kategori.png](04-create-kategori.png) | Kategori Pengujian dibuat |
| [05-update-kategori.png](05-update-kategori.png) | Kategori Pengujian Revisi |
| [06a-read-alat.png](06a-read-alat.png) | Daftar alat awal dan formulir tambah |
| [06-create-alat.png](06-create-alat.png) | TEST-A001 dibuat, stok 5, dua kategori |
| [07-update-alat.png](07-update-alat.png) | TEST-A001 stok 8 dan nama revisi |
| [08a-sebelum-delete-alat.png](08a-sebelum-delete-alat.png) | TEST-DEL01 dibuat |
| [08b-konfirmasi-delete-alat.png](08b-konfirmasi-delete-alat.png) | Dialog konfirmasi penghapusan |
| [08c-delete-alat-berhasil.png](08c-delete-alat-berhasil.png) | TEST-DEL01 dihapus |
| [09a-konfirmasi-delete-kategori.png](09a-konfirmasi-delete-kategori.png) | Dialog konfirmasi penghapusan kategori |
| [09b-sebelum-delete-kategori.png](09b-sebelum-delete-kategori.png) | Kategori Uji Hapus masih terlihat |
| [09-delete-kategori.png](09-delete-kategori.png) | Kategori Uji Hapus berhasil dihapus |
| [09c-daftar-peminjaman-awal.png](09c-daftar-peminjaman-awal.png) | Daftar awal 15 pengajuan; tiga halaman |
| [09d-form-kosong.png](09d-form-kosong.png) | Halaman formulir pengajuan baru |
| [10a-form-peminjaman.png](10a-form-peminjaman.png) | Form dengan satu alat |
| [10b-tambah-baris-alat.png](10b-tambah-baris-alat.png) | Form dengan dua baris alat |
| [10c-hapus-baris-alat.png](10c-hapus-baris-alat.png) | Baris kedua dihapus |
| [11a-positive-diajukan.png](11a-positive-diajukan.png) | ID 16 diajukan, stok 8 |
| [11b-positive-disetujui.png](11b-positive-disetujui.png) | ID 16 disetujui, stok 6 |
| [11c-positive-dikembalikan.png](11c-positive-dikembalikan.png) | ID 16 dikembalikan, stok 8 |
| [12-form-negative.png](12-form-negative.png) | Form permintaan 10 unit dari stok 8 |
| [12a-negative-diajukan.png](12a-negative-diajukan.png) | ID 17 diajukan, permintaan 10 dari stok 8 |
| [12b-negative-stok-gagal.png](12b-negative-stok-gagal.png) | Persetujuan gagal; stok 8 dan status tetap |
| [13a-rollback-stok-awal.png](13a-rollback-stok-awal.png) | Stok TEST-A001 = 8 dan TEST-A002 = 2 |
| [13b-rollback-sebelum.png](13b-rollback-sebelum.png) | ID 17 diedit: permintaan 2 dan 3 |
| [13c-rollback-gagal.png](13c-rollback-gagal.png) | Stok kabel gagal; stok kedua alat tetap |
| [14a-ruangan-uji-bentrok.png](14a-ruangan-uji-bentrok.png) | TEST-R302 dibuat |
| [14a2-ruangan-diajukan.png](14a2-ruangan-diajukan.png) | ID 18 ruangan saja, 08–10 |
| [14b-ruangan-disetujui.png](14b-ruangan-disetujui.png) | ID 18 disetujui; bukti diambil setelah uji bentrok |
| [14c-bentrok-jadwal.png](14c-bentrok-jadwal.png) | ID 19 bentrok jadwal dengan ID 18; stok 8 |
| [15-validasi-jam.png](15-validasi-jam.png) | Jam selesai sebelum jam mulai ditolak |
| [15a-dua-tab-sebelum.png](15a-dua-tab-sebelum.png) | ID 19 jadwal direvisi menjadi 11–12 |
| [15b-tab-kedua-sebelum.png](15b-tab-kedua-sebelum.png) | Tab kedua sebelum persetujuan |
| [16a-persetujuan-pertama.png](16a-persetujuan-pertama.png) | Persetujuan pertama; stok 6 |
| [16b-persetujuan-ganda-gagal.png](16b-persetujuan-ganda-gagal.png) | Permintaan kedua ditolak; tampilan masih data lama |
| [16c-persetujuan-ganda-verifikasi.png](16c-persetujuan-ganda-verifikasi.png) | Setelah refresh, stok 6 dan hanya satu log SETUJUI |
| [17a-pengembalian-ruangan-alat.png](17a-pengembalian-ruangan-alat.png) | ID 19 dikembalikan, stok kembali 8 |
| [17b-pengembalian-ruangan.png](17b-pengembalian-ruangan.png) | ID 18 dikembalikan |
| [18a-konfirmasi-hapus-pengajuan.png](18a-konfirmasi-hapus-pengajuan.png) | Dialog hapus ID 17 |
| [18b-hapus-pengajuan-berhasil.png](18b-hapus-pengajuan-berhasil.png) | Daftar setelah ID 17 dihapus, total 18 |
| [19a-dashboard-semua-data.png](19a-dashboard-semua-data.png) | Dashboard total 18; status 6/3/2/7, jenis 7/6/5 |
| [19b-dashboard-filter.png](19b-dashboard-filter.png) | Filter Dikembalikan: 7; jenis 2/2/3 |
| [19c-pagination-halaman-1.png](19c-pagination-halaman-1.png) | Filter Dikembalikan halaman 1, lima data |
| [19d-pagination-halaman-2.png](19d-pagination-halaman-2.png) | Filter Dikembalikan halaman 2, dua data |

Catatan: uji persetujuan ganda adalah pengujian dua tab secara berurutan, bukan pengujian beban serentak. Pengujian database otomatis dan build produksi tidak dibuktikan oleh screenshot ini.

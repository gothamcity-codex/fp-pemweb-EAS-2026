# Kontrak integrasi SIM-TU

Backend `http://127.0.0.1:3000`, prefix `/api`. Frontend Vite menggunakan helper `src/api.js` dengan path tanpa `/api`, misalnya `api('/dashboard')`. Semua ID integer positif; enum status menggunakan huruf kapital. Error berbentuk `{ "message": "..." }`. Data tunggal/list memakai `{ "data": ... }`. Gunakan Content-Type application/json untuk request JSON.

## Sudah dibuat oleh Anggota 1

### GET /api/health

Menjalankan `SELECT 1`. Respons 200 `{"message":"Backend dan database terhubung."}` jika berhasil.

### PATCH /api/peminjaman/:id/status

Request setujui: `{ "status": "DISETUJUI" }`; tolak: `{ "status": "DITOLAK", "alasanTolak": "Jadwal tidak tersedia" }`; kembali: `{ "status": "DIKEMBALIKAN" }`. Response 200 `{ "message": "Status berhasil diperbarui.", "data": { ...recordPeminjaman } }`. Data tidak berisi relasi; refresh GET detail setelah berhasil. 400 jika input salah, 404 ID tidak ditemukan, 409 konflik status/stok/jadwal/transaksi, 500 error internal. API tidak mengubah status menjadi DITOLAK jika persetujuan gagal. UI perlu menampilkan message dari response.

### GET /api/dashboard

Query opsional: `search`, `status`, `jenisPeminjaman` (`ruangan`, `alat`, `keduanya`), `kategoriId` (integer). Gabungan filter memakai AND; search cocok dengan namaPeminjam, kodePeminjaman, nrpNip, atau keperluan secara case-insensitive. Kategori mencocokkan pengajuan yang mempunyai setidaknya satu alat dalam kategori tersebut. Tidak menghitung pengajuan dua kali walaupun lebih dari satu alat cocok. Parameter page/limit tidak membatasi dashboard.

```json
{
  "data": {
    "total": 15,
    "perStatus": { "DIAJUKAN": 6, "DISETUJUI": 3, "DITOLAK": 2, "DIKEMBALIKAN": 4 },
    "perJenis": { "ruangan": 6, "alat": 5, "keduanya": 4 }
  },
  "filters": {
    "status": [{ "value": "DIAJUKAN", "label": "Diajukan" }],
    "jenis": [{ "value": "ruangan", "label": "Ruangan saja" }]
  }
}
```

Contoh disingkat: API sebenarnya menyertakan semua pilihan filter. UI dashboard memakai pilihan dari API.

## Endpoint anggota 2 dan 3

### Anggota 2
- `GET /api/peminjaman?search=&status=&jenisPeminjaman=&kategoriId=&sortBy=createdAt&order=desc&page=1&limit=5` → `{ data: [...], meta: { page, limit, total, totalPages } }`. Gunakan `filterPeminjaman(req.query)` dari `backend/lib/filter.js` untuk where pada findMany dan count. Validasi page/limit/sort; sortBy whitelist `createdAt`, `tanggalPinjam`, `namaPeminjam`, `kodePeminjaman`, `status`. Gunakan id sebagai tie breaker untuk paging stabil. Default limit 5 agar 15 data seed terbagi tiga halaman.
- `GET /api/peminjaman/:id` → `{data: {...peminjaman, ruangan, detailPeminjaman: [{...detail, alat}], logAktivitas: [...]}}`. Urutkan log `createdAt` dan `id`.
- `GET /api/ruangan`, `/api/alat`, `/api/kategori` → `{data:[...]}` (semua pilihan untuk dropdown, tanpa paging). Untuk dropdown kategori gunakan namaKategori, untuk alat gunakan namaAlat dan stokTersedia, ruangan gunakan namaRuangan.

### Anggota 3
- `POST /api/peminjaman`, `PUT /api/peminjaman/:id`, `DELETE /api/peminjaman/:id`.
- `POST`, `PUT /:id`, `DELETE /:id` pada master `/api/ruangan`, `/api/alat`, `/api/kategori` (gunakan router GET master yang sama milik anggota 2). GET list/detail master bila dibutuhkan koordinasikan dengan anggota 2.
- Form payload yang disarankan:

```json
{
  "namaPeminjam": "Mahasiswa A",
  "nrpNip": "5026xxxxxx",
  "keperluan": "Presentasi",
  "tanggalPinjam": "2026-12-16",
  "jamMulai": "08:00",
  "jamSelesai": "10:00",
  "ruanganId": 1,
  "detailPeminjaman": [{ "alatId": 1, "jumlah": 2 }]
}
```

Backend membuat kodePeminjaman unik (jangan memakai count + 1 tanpa proteksi), status DIAJUKAN; tanggal diubah ke Date UTC midnight dari YYYY-MM-DD (tanggal valid, tanpa timezone lokal), jam HH:mm dalam waktu kampus WIB, tidak lintas tanggal. `ruanganId: null` untuk alat saja; detail kosong untuk ruangan saja. Wajib minimal salah satu. Validasi semua input, ID referensi, jumlah integer positif, tidak ada alat duplikat. Pengajuan dibuat dengan nested create atau transaction, log AJUKAN disertakan.

Status, stok dan log tidak boleh diubah langsung lewat PUT form. Edit/delete hanya DIAJUKAN; gunakan transaction Serializable dan guard status pada update/delete agar tidak bentrok dengan PATCH approval. Status terminal dikunci. Saat pengajuan dihapus, detail/log ikut terhapus sesuai foreign key.

Untuk master alat, stok awal tersedia = stokTotal. Jika stokTotal diedit, stokTersedia baru = stokTotal baru - (stokTotal lama - stokTersedia lama), tidak boleh negatif; transaksi dengan isolation Serializable. Jangan izinkan stokTersedia diedit bebas. Master yang direferensikan pinjaman tidak boleh dihapus (restrict). Ubah kategori dan relasinya secara konsisten; tangani P2002/P2003.

## Integrasi file

Backend: tambahkan GET, POST, PUT, DELETE ke `routes/peminjaman.js` tanpa mengubah route PATCH. Daftarkan router master di `app.js` sebelum middleware 404. Pakai Prisma singleton `backend/db.js`; jangan buat PrismaClient di setiap route. `lib/status.js` menyediakan STATUS, idValid, gagal. `lib/filter.js` dipakai daftar dan dashboard.

Frontend: tambah `src/pages/Peminjaman.jsx`, `DetailPeminjaman.jsx`, `FormPeminjaman.jsx`, `Inventaris.jsx` atau nama yang disepakati. Daftarkan route `/peminjaman`, `/peminjaman/:id`, `/peminjaman/baru`, `/inventaris` di App.jsx. Ubah label navigasi yang belum aktif menjadi Link setelah halaman ada. Ikuti tampilan dashboard (Tailwind slate, latar abu terang, kartu putih). Gunakan `api('/peminjaman/...', {method:'PATCH', headers:{'Content-Type':'application/json'}, body:JSON.stringify(...)})` dan tangani loading/error. Jangan lupa dropdown dari backend. Setelah anggota 2/3 menambah API, uji alur melalui UI.

## Catatan implementasi anggota 3

Master alat menerima `kodeAlat`, `namaAlat`, `stokTotal` dan `kategoriIds` (array ID). Master ruangan menerima `kodeRuangan`, `namaRuangan`, `kapasitas`, `lokasi`; kategori menerima `namaKategori`. POST mengembalikan HTTP 201, PUT/DELETE HTTP 200. DELETE mengembalikan `{message}`. GET list master tetap menggunakan endpoint anggota 2. Kategori yang masih terhubung ke alat tidak boleh dihapus; lepaskan relasinya melalui edit alat terlebih dahulu. Kode peminjaman dibuat dengan UUID. Status dan stok tidak dapat diatur melalui payload formulir.

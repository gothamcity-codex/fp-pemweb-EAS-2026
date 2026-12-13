CREATE TYPE "StatusPeminjaman" AS ENUM ('DIAJUKAN', 'DISETUJUI', 'DITOLAK', 'DIKEMBALIKAN');

CREATE TABLE "Ruangan" (
    "id" SERIAL NOT NULL,
    "kodeRuangan" TEXT NOT NULL,
    "namaRuangan" TEXT NOT NULL,
    "kapasitas" INTEGER NOT NULL CHECK ("kapasitas" > 0),
    "lokasi" TEXT NOT NULL,
    CONSTRAINT "Ruangan_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Kategori" (
    "id" SERIAL NOT NULL,
    "namaKategori" TEXT NOT NULL,
    CONSTRAINT "Kategori_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Alat" (
    "id" SERIAL NOT NULL,
    "kodeAlat" TEXT NOT NULL,
    "namaAlat" TEXT NOT NULL,
    "stokTotal" INTEGER NOT NULL,
    "stokTersedia" INTEGER NOT NULL,
    CONSTRAINT "Alat_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Alat_stok_check" CHECK ("stokTotal" >= 0 AND "stokTersedia" >= 0 AND "stokTersedia" <= "stokTotal")
);
CREATE TABLE "AlatKategori" (
    "alatId" INTEGER NOT NULL,
    "kategoriId" INTEGER NOT NULL,
    CONSTRAINT "AlatKategori_pkey" PRIMARY KEY ("alatId", "kategoriId")
);
CREATE TABLE "Peminjaman" (
    "id" SERIAL NOT NULL,
    "kodePeminjaman" TEXT NOT NULL,
    "namaPeminjam" TEXT NOT NULL,
    "nrpNip" TEXT NOT NULL,
    "keperluan" TEXT NOT NULL,
    "tanggalPinjam" DATE NOT NULL,
    "jamMulai" VARCHAR(5) NOT NULL,
    "jamSelesai" VARCHAR(5) NOT NULL,
    "ruanganId" INTEGER,
    "status" "StatusPeminjaman" NOT NULL DEFAULT 'DIAJUKAN',
    "alasanTolak" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Peminjaman_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Peminjaman_jam_check" CHECK ("jamMulai" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' AND "jamSelesai" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' AND "jamMulai" < "jamSelesai")
);
CREATE TABLE "DetailPeminjaman" (
    "id" SERIAL NOT NULL,
    "peminjamanId" INTEGER NOT NULL,
    "alatId" INTEGER NOT NULL,
    "jumlah" INTEGER NOT NULL CHECK ("jumlah" > 0),
    CONSTRAINT "DetailPeminjaman_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "LogAktivitas" (
    "id" SERIAL NOT NULL,
    "peminjamanId" INTEGER NOT NULL,
    "aksi" TEXT NOT NULL,
    "statusLama" "StatusPeminjaman",
    "statusBaru" "StatusPeminjaman" NOT NULL,
    "keterangan" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LogAktivitas_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Ruangan_kodeRuangan_key" ON "Ruangan"("kodeRuangan");
CREATE UNIQUE INDEX "Kategori_namaKategori_key" ON "Kategori"("namaKategori");
CREATE UNIQUE INDEX "Alat_kodeAlat_key" ON "Alat"("kodeAlat");
CREATE UNIQUE INDEX "Peminjaman_kodePeminjaman_key" ON "Peminjaman"("kodePeminjaman");
CREATE INDEX "Peminjaman_ruanganId_tanggalPinjam_status_idx" ON "Peminjaman"("ruanganId", "tanggalPinjam", "status");
CREATE UNIQUE INDEX "DetailPeminjaman_peminjamanId_alatId_key" ON "DetailPeminjaman"("peminjamanId", "alatId");
ALTER TABLE "AlatKategori" ADD CONSTRAINT "AlatKategori_alatId_fkey" FOREIGN KEY ("alatId") REFERENCES "Alat"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AlatKategori" ADD CONSTRAINT "AlatKategori_kategoriId_fkey" FOREIGN KEY ("kategoriId") REFERENCES "Kategori"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Peminjaman" ADD CONSTRAINT "Peminjaman_ruanganId_fkey" FOREIGN KEY ("ruanganId") REFERENCES "Ruangan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "DetailPeminjaman" ADD CONSTRAINT "DetailPeminjaman_peminjamanId_fkey" FOREIGN KEY ("peminjamanId") REFERENCES "Peminjaman"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DetailPeminjaman" ADD CONSTRAINT "DetailPeminjaman_alatId_fkey" FOREIGN KEY ("alatId") REFERENCES "Alat"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "LogAktivitas" ADD CONSTRAINT "LogAktivitas_peminjamanId_fkey" FOREIGN KEY ("peminjamanId") REFERENCES "Peminjaman"("id") ON DELETE CASCADE ON UPDATE CASCADE;

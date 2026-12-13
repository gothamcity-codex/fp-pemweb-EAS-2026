const STATUS = ['DIAJUKAN', 'DISETUJUI', 'DITOLAK', 'DIKEMBALIKAN'];

function gagal(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  throw error;
}

function idValid(value) {
  if (typeof value !== 'string' && typeof value !== 'number') return false;
  return /^[1-9]\d*$/.test(String(value)) && Number(value) <= 2147483647;
}

async function ubahStatus(prisma, id, statusBaru, alasanTolak) {
  if (!idValid(id)) gagal('ID peminjaman tidak valid.');
  id = Number(id);
  if (!STATUS.includes(statusBaru)) gagal('Status tujuan tidak valid.');
  if (statusBaru === 'DITOLAK' && (typeof alasanTolak !== 'string' || !alasanTolak.trim())) {
    gagal('Alasan penolakan wajib diisi.');
  }

  try {
    return await prisma.$transaction(async (tx) => {
      const pinjam = await tx.peminjaman.findUnique({
        where: { id },
        include: { detailPeminjaman: { orderBy: { id: 'asc' }, include: { alat: true } } }
      });
      if (!pinjam) gagal('Peminjaman tidak ditemukan.', 404);

      const tujuan = {
        DIAJUKAN: ['DISETUJUI', 'DITOLAK'],
        DISETUJUI: ['DIKEMBALIKAN'],
        DITOLAK: [],
        DIKEMBALIKAN: []
      };
      if (!tujuan[pinjam.status].includes(statusBaru)) {
        gagal(`Status ${pinjam.status} tidak bisa diubah menjadi ${statusBaru}.`, 409);
      }

      if (statusBaru === 'DISETUJUI') {
        if (!pinjam.ruanganId && pinjam.detailPeminjaman.length === 0) {
          gagal('Pengajuan harus berisi ruangan atau alat.');
        }
        if (pinjam.ruanganId) {
          const bentrok = await tx.peminjaman.findFirst({
            where: {
              id: { not: id },
              ruanganId: pinjam.ruanganId,
              tanggalPinjam: pinjam.tanggalPinjam,
              status: 'DISETUJUI',
              jamMulai: { lt: pinjam.jamSelesai },
              jamSelesai: { gt: pinjam.jamMulai }
            }
          });
          if (bentrok) gagal(`Jadwal ruangan bentrok dengan ${bentrok.kodePeminjaman}.`, 409);
        }
        // Semua update di dalam transaksi. Jika salah satu gagal, semuanya batal.
        for (const detail of pinjam.detailPeminjaman) {
          const hasil = await tx.alat.updateMany({
            where: { id: detail.alatId, stokTersedia: { gte: detail.jumlah } },
            data: { stokTersedia: { decrement: detail.jumlah } }
          });
          if (hasil.count !== 1) gagal(`Stok ${detail.alat.namaAlat} tidak mencukupi.`, 409);
        }
      }

      if (statusBaru === 'DIKEMBALIKAN') {
        for (const detail of pinjam.detailPeminjaman) {
          if (detail.alat.stokTersedia + detail.jumlah > detail.alat.stokTotal) {
            gagal(`Stok ${detail.alat.namaAlat} melebihi stok total.`, 409);
          }
          await tx.alat.update({
            where: { id: detail.alatId },
            data: { stokTersedia: { increment: detail.jumlah } }
          });
        }
      }

      const hasil = await tx.peminjaman.updateMany({
        where: { id, status: pinjam.status },
        data: { status: statusBaru, alasanTolak: statusBaru === 'DITOLAK' ? alasanTolak.trim() : null }
      });
      if (hasil.count !== 1) gagal('Status sudah berubah. Muat ulang data.', 409);
      await tx.logAktivitas.create({
        data: {
          peminjamanId: id,
          aksi: statusBaru === 'DISETUJUI' ? 'SETUJUI' : statusBaru === 'DITOLAK' ? 'TOLAK' : 'KEMBALIKAN',
          statusLama: pinjam.status,
          statusBaru,
          keterangan: statusBaru === 'DITOLAK' ? alasanTolak.trim() : 'Status peminjaman diperbarui.'
        }
      });
      return tx.peminjaman.findUnique({ where: { id } });
    }, { isolationLevel: 'Serializable', maxWait: 10000, timeout: 20000 });
  } catch (error) {
    // PostgreSQL menolak salah satu transaksi jika terjadi konflik bersamaan.
    if (error.code === 'P2034') gagal('Terjadi konflik transaksi. Muat ulang lalu coba lagi.', 409);
    throw error;
  }
}

module.exports = { STATUS, gagal, idValid, ubahStatus };

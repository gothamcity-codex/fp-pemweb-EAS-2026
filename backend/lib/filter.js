const { STATUS, gagal, idValid } = require('./status');

// Gunakan fungsi yang sama di GET /api/peminjaman agar rekap dan daftar konsisten.
function filterPeminjaman(query = {}) {
  const { search, status, jenisPeminjaman, kategoriId } = query;
  const where = {};
  if (search !== undefined && search !== '') {
    if (typeof search !== 'string') gagal('Search tidak valid.');
    if (search.trim()) {
      where.OR = ['namaPeminjam', 'kodePeminjaman', 'nrpNip', 'keperluan'].map(field => ({
        [field]: { contains: search.trim(), mode: 'insensitive' }
      }));
    }
  }
  if (status !== undefined && status !== '') {
    if (!STATUS.includes(status)) gagal('Filter status tidak valid.');
    where.status = status;
  }
  if (jenisPeminjaman !== undefined && jenisPeminjaman !== '') {
    if (!['ruangan', 'alat', 'keduanya'].includes(jenisPeminjaman)) gagal('Filter jenis peminjaman tidak valid.');
    where.ruanganId = jenisPeminjaman === 'alat' ? null : { not: null };
    where.detailPeminjaman = jenisPeminjaman === 'ruangan' ? { none: {} } : { some: {} };
  }
  if (kategoriId !== undefined && kategoriId !== '') {
    if (!idValid(kategoriId)) gagal('Filter kategori tidak valid.');
    // AND menjaga kondisi jenisPeminjaman yang mungkin sudah ada.
    where.AND = [{ detailPeminjaman: { some: { alat: { alatKategori: { some: { kategoriId: Number(kategoriId) } } } } } }];
  }
  return where;
}

function rekapPeminjaman(rows) {
  const perStatus = Object.fromEntries(STATUS.map(status => [status, 0]));
  const perJenis = { ruangan: 0, alat: 0, keduanya: 0 };
  for (const row of rows) {
    perStatus[row.status]++;
    if (row.ruanganId && row.detailPeminjaman.length) perJenis.keduanya++;
    else if (row.ruanganId) perJenis.ruangan++;
    else if (row.detailPeminjaman.length) perJenis.alat++;
  }
  return { total: rows.length, perStatus, perJenis };
}

async function ambilDashboard(prisma, query) {
  const rows = await prisma.peminjaman.findMany({
    where: filterPeminjaman(query),
    select: { status: true, ruanganId: true, detailPeminjaman: { select: { id: true } } }
  });
  return rekapPeminjaman(rows);
}

module.exports = { filterPeminjaman, rekapPeminjaman, ambilDashboard };

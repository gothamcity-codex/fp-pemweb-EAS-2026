const { randomUUID } = require('node:crypto');
const { gagal, idValid } = require('./status');

function text(value, label) {
  if (typeof value !== 'string' || !value.trim()) gagal(`${label} wajib diisi.`);
  return value.trim();
}
function integer(value, label, minimum = 1) {
  if (!Number.isInteger(value) || value < minimum || value > 2147483647) gagal(`${label} harus bilangan bulat minimal ${minimum}.`);
  return value;
}
function id(value) {
  if (!idValid(value)) gagal('ID tidak valid.');
  return Number(value);
}
function pinjamInput(body = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) gagal('Payload tidak valid.');
  const date = body.tanggalPinjam;
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) gagal('Tanggal pinjam tidak valid.');
  const tanggalPinjam = new Date(`${date}T00:00:00.000Z`);
  if (!Number.isFinite(+tanggalPinjam) || tanggalPinjam.toISOString().slice(0, 10) !== date || date.startsWith('0000')) gagal('Tanggal pinjam tidak valid.');
  const { jamMulai, jamSelesai } = body;
  const time = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
  if (typeof jamMulai !== 'string' || typeof jamSelesai !== 'string' || !time.test(jamMulai) || !time.test(jamSelesai) || jamMulai >= jamSelesai) gagal('Jam selesai harus setelah jam mulai dan format jam HH:mm.');
  const ruanganId = body.ruanganId == null ? null : id(body.ruanganId);
  const raw = body.detailPeminjaman ?? [];
  if (!Array.isArray(raw)) gagal('Daftar alat tidak valid.');
  const items = raw.map(item => ({ alatId: id(item?.alatId), jumlah: integer(item?.jumlah, 'Jumlah alat') }));
  if (new Set(items.map(item => item.alatId)).size !== items.length) gagal('Alat tidak boleh dipilih dua kali.');
  if (!ruanganId && !items.length) gagal('Pilih minimal satu ruangan atau alat.');
  return { data: { namaPeminjam: text(body.namaPeminjam, 'Nama peminjam'), nrpNip: text(body.nrpNip, 'NRP/NIP'), keperluan: text(body.keperluan, 'Keperluan'), tanggalPinjam, jamMulai, jamSelesai, ruanganId }, items };
}
async function references(tx, data, items) {
  if (data.ruanganId && !await tx.ruangan.findUnique({ where: { id: data.ruanganId } })) gagal('Ruangan tidak ditemukan.');
  if (items.length && await tx.alat.count({ where: { id: { in: items.map(item => item.alatId) } } }) !== items.length) gagal('Salah satu alat tidak ditemukan.');
}
const serial = { isolationLevel: 'Serializable', maxWait: 10000, timeout: 20000 };
function handle(error, next) {
  const errors = { P2002: ['Kode atau nama sudah digunakan.', 409], P2003: ['Data masih digunakan atau referensi tidak valid.', 409], P2025: ['Data tidak ditemukan.', 404], P2034: ['Konflik transaksi. Muat ulang dan coba lagi.', 409] };
  if (errors[error.code]) { const [message, statusCode] = errors[error.code]; return next(Object.assign(new Error(message), { statusCode })); }
  next(error);
}
function registerPeminjaman(router, prisma) {
  router.post('/', async (req, res, next) => {
    try {
      const { data, items } = pinjamInput(req.body);
      const result = await prisma.$transaction(async tx => {
        await references(tx, data, items);
        return tx.peminjaman.create({ data: { ...data, kodePeminjaman: `PJ-${randomUUID()}`, status: 'DIAJUKAN', detailPeminjaman: { create: items }, logAktivitas: { create: { aksi: 'AJUKAN', statusBaru: 'DIAJUKAN', keterangan: 'Pengajuan dibuat.' } } } });
      }, serial);
      res.status(201).json({ message: 'Pengajuan berhasil dibuat.', data: result });
    } catch (error) { handle(error, next); }
  });
  router.put('/:id', async (req, res, next) => {
    try {
      const recordId = id(req.params.id);
      const { data, items } = pinjamInput(req.body);
      const result = await prisma.$transaction(async tx => {
        const old = await tx.peminjaman.findUnique({ where: { id: recordId } });
        if (!old) gagal('Peminjaman tidak ditemukan.', 404);
        if (old.status !== 'DIAJUKAN') gagal('Hanya pengajuan DIAJUKAN yang dapat diedit.', 409);
        await references(tx, data, items);
        if ((await tx.peminjaman.updateMany({ where: { id: recordId, status: 'DIAJUKAN' }, data })).count !== 1) gagal('Status sudah berubah.', 409);
        await tx.detailPeminjaman.deleteMany({ where: { peminjamanId: recordId } });
        if (items.length) await tx.detailPeminjaman.createMany({ data: items.map(item => ({ ...item, peminjamanId: recordId })) });
        return tx.peminjaman.findUnique({ where: { id: recordId } });
      }, serial);
      res.json({ message: 'Pengajuan berhasil diubah.', data: result });
    } catch (error) { handle(error, next); }
  });
  router.delete('/:id', async (req, res, next) => {
    try {
      const recordId = id(req.params.id);
      await prisma.$transaction(async tx => {
        const old = await tx.peminjaman.findUnique({ where: { id: recordId } });
        if (!old) gagal('Peminjaman tidak ditemukan.', 404);
        if (old.status !== 'DIAJUKAN') gagal('Hanya pengajuan DIAJUKAN yang dapat dihapus.', 409);
        if ((await tx.peminjaman.deleteMany({ where: { id: recordId, status: 'DIAJUKAN' } })).count !== 1) gagal('Status sudah berubah.', 409);
      }, serial);
      res.json({ message: 'Pengajuan berhasil dihapus.' });
    } catch (error) { handle(error, next); }
  });
}
function masterInput(type, body = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) gagal('Payload tidak valid.');
  if (type === 'ruangan') return { data: { kodeRuangan: text(body.kodeRuangan, 'Kode ruangan'), namaRuangan: text(body.namaRuangan, 'Nama ruangan'), kapasitas: integer(body.kapasitas, 'Kapasitas'), lokasi: text(body.lokasi, 'Lokasi') } };
  if (type === 'kategori') return { data: { namaKategori: text(body.namaKategori, 'Nama kategori') } };
  const raw = body.kategoriIds ?? [];
  if (!Array.isArray(raw)) gagal('Kategori tidak valid.');
  const kategoriIds = [...new Set(raw.map(id))];
  return { data: { kodeAlat: text(body.kodeAlat, 'Kode alat'), namaAlat: text(body.namaAlat, 'Nama alat'), stokTotal: integer(body.stokTotal, 'Stok total', 0) }, kategoriIds };
}
function registerMaster(router, prisma) {
  for (const type of ['ruangan', 'alat', 'kategori']) {
    const save = editing => async (req, res, next) => {
      try {
        const recordId = editing ? id(req.params.id) : null;
        const { data, kategoriIds } = masterInput(type, req.body);
        const result = await prisma.$transaction(async tx => {
          const model = tx[type];
          const old = editing ? await model.findUnique({ where: { id: recordId } }) : null;
          if (editing && !old) gagal('Data tidak ditemukan.', 404);
          if (type === 'alat') {
            const used = old ? old.stokTotal - old.stokTersedia : 0;
            if (data.stokTotal < used) gagal(`Stok total minimal ${used} karena alat sedang dipinjam.`, 409);
            data.stokTersedia = data.stokTotal - used;
            if (kategoriIds.length && await tx.kategori.count({ where: { id: { in: kategoriIds } } }) !== kategoriIds.length) gagal('Kategori tidak ditemukan.');
            if (editing) await tx.alatKategori.deleteMany({ where: { alatId: recordId } });
            data.alatKategori = { create: kategoriIds.map(kategoriId => ({ kategoriId })) };
          }
          return editing ? model.update({ where: { id: recordId }, data }) : model.create({ data });
        }, serial);
        res.status(editing ? 200 : 201).json({ message: 'Data berhasil disimpan.', data: result });
      } catch (error) { handle(error, next); }
    };
    router.post(`/${type}`, save(false));
    router.put(`/${type}/:id`, save(true));
    router.delete(`/${type}/:id`, async (req, res, next) => {
      try {
        await prisma.$transaction(async tx => {
          const recordId = id(req.params.id);
          if (type === 'kategori' && await tx.alatKategori.count({ where: { kategoriId: recordId } })) gagal('Kategori masih digunakan oleh alat. Lepaskan kategori terlebih dahulu.', 409);
          await tx[type].delete({ where: { id: recordId } });
        }, serial);
        res.json({ message: 'Data berhasil dihapus.' });
      } catch (error) { handle(error, next); }
    });
  }
}
module.exports = { pinjamInput, masterInput, registerPeminjaman, registerMaster };

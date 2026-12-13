// Uji HTTP + Prisma + PostgreSQL asli. Jalankan di project/branch Neon khusus test.
const test = require('node:test');
const assert = require('node:assert/strict');

if (process.env.SIMTU_TEST_DB !== '1') {
  test('Integrasi DB', { skip: 'Set SIMTU_TEST_DB=1 setelah memastikan .env mengarah ke DB uji.' }, () => {});
} else {
  const app = require('../app');
  const prisma = require('../db');
  test('API transaksi dan dashboard pada PostgreSQL', async t => {
    const code = `TEST-${Date.now()}`;
    const roomIds = [], alatIds = [], pinjamIds = [];
    const server = app.listen(0, '127.0.0.1');
    await new Promise((resolve, reject) => { server.once('listening', resolve); server.once('error', reject); });
    const base = `http://127.0.0.1:${server.address().port}/api`;
    async function request(path, body) {
      const res = await fetch(base + path, body ? { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {});
      return { status: res.status, body: await res.json() };
    }
    const action = (p, status, alasanTolak) => request(`/peminjaman/${p.id}/status`, { status, alasanTolak });
    async function createLoan(suffix, room, items, start = '08:00', end = '10:00') {
      const p = await prisma.peminjaman.create({ data: {
        kodePeminjaman: `${code}-${suffix}`, namaPeminjam: code, nrpNip: 'TEST', keperluan: 'Pengujian',
        tanggalPinjam: new Date('2026-12-30T00:00:00Z'), jamMulai: start, jamSelesai: end,
        ruanganId: room?.id ?? null,
        ...(items.length ? { detailPeminjaman: { create: items.map(([a, jumlah]) => ({ alatId: a.id, jumlah })) } } : {})
      } });
      pinjamIds.push(p.id); return p;
    }
    const getStock = async a => (await prisma.alat.findUniqueOrThrow({ where: { id: a.id } })).stokTersedia;
    const getStatus = async p => (await prisma.peminjaman.findUniqueOrThrow({ where: { id: p.id } })).status;
    const logCount = p => prisma.logAktivitas.count({ where: { peminjamanId: p.id } });
    try {
      const health = await request('/health'); assert.equal(health.status, 200);
      const room = await prisma.ruangan.create({ data: { kodeRuangan: code, namaRuangan: 'Ruang Test', kapasitas: 10, lokasi: 'Test' } }); roomIds.push(room.id);
      const a = await prisma.alat.create({ data: { kodeAlat: `${code}-A`, namaAlat: 'HDMI test', stokTotal: 10, stokTersedia: 10 } }); alatIds.push(a.id);
      const b = await prisma.alat.create({ data: { kodeAlat: `${code}-B`, namaAlat: 'Proyektor test', stokTotal: 1, stokTersedia: 1 } }); alatIds.push(b.id);
      const p = await createLoan('1', room, [[a, 2], [b, 1]]);
      const kurang = await createLoan('2', null, [[a, 1], [b, 1]]);
      const bentrok = await createLoan('3', room, [], '09:00', '11:00');
      const sebelah = await createLoan('4', room, [], '10:00', '11:00');
      await t.test('positive case dan duplikat', async () => {
        assert.equal((await action(p, 'DISETUJUI')).status, 200);
        assert.equal(await getStock(a), 8); assert.equal(await getStock(b), 0);
        assert.equal(await logCount(p), 1);
        assert.equal((await action(p, 'DISETUJUI')).status, 409);
        assert.equal(await getStock(a), 8); assert.equal(await logCount(p), 1);
      });
      await t.test('rollback stok kurang dan bentrok, batas jam tidak bentrok', async () => {
        assert.equal((await action(kurang, 'DISETUJUI')).status, 409);
        assert.equal(await getStock(a), 8); assert.equal(await getStatus(kurang), 'DIAJUKAN'); assert.equal(await logCount(kurang), 0);
        assert.equal((await action(bentrok, 'DISETUJUI')).status, 409); assert.equal(await getStatus(bentrok), 'DIAJUKAN');
        assert.equal((await action(sebelah, 'DISETUJUI')).status, 200);
      });
      await t.test('pengembalian dan penolakan', async () => {
        assert.equal((await action(p, 'DIKEMBALIKAN')).status, 200);
        assert.equal(await getStock(a), 10); assert.equal(await getStock(b), 1);
        assert.equal((await action(p, 'DIKEMBALIKAN')).status, 409); assert.equal(await logCount(p), 2);
        assert.equal((await action(kurang, 'DITOLAK', 'Stok tidak cukup')).status, 200);
        assert.equal(await getStatus(kurang), 'DITOLAK');
      });
      await t.test('dua persetujuan bersamaan pada jadwal sama', async () => {
        const x = await createLoan('5', room, [], '13:00', '14:00');
        const y = await createLoan('6', room, [], '13:30', '14:30');
        const results = await Promise.all([action(x, 'DISETUJUI'), action(y, 'DISETUJUI')]);
        assert.deepEqual(results.map(r => r.status).sort(), [200, 409]);
        assert.equal((await Promise.all([getStatus(x), getStatus(y)])).filter(s => s === 'DISETUJUI').length, 1);
      });
      await t.test('dua persetujuan bersamaan untuk stok terakhir', async () => {
        const x = await createLoan('7', null, [[b, 1]]);
        const y = await createLoan('8', null, [[b, 1]]);
        const results = await Promise.all([action(x, 'DISETUJUI'), action(y, 'DISETUJUI')]);
        assert.deepEqual(results.map(r => r.status).sort(), [200, 409]);
        assert.equal(await getStock(b), 0);
      });
      await t.test('dashboard sesuai seluruh record terfilter, page/limit diabaikan', async () => {
        const r = await request(`/dashboard?search=${code}&page=2&limit=2`);
        assert.equal(r.status, 200); assert.equal(r.body.data.total, pinjamIds.length);
        const dbCount = await prisma.peminjaman.count({ where: { namaPeminjam: code, status: 'DISETUJUI' } });
        const filtered = await request(`/dashboard?search=${code}&status=DISETUJUI`);
        assert.equal(filtered.body.data.total, dbCount); assert.equal(filtered.body.data.perStatus.DISETUJUI, dbCount);
      });
    } finally {
      // Hapus hanya record yang dibuat oleh pengujian ini, bukan data kelompok.
      try {
        await prisma.peminjaman.deleteMany({ where: { id: { in: pinjamIds } } });
        await prisma.alat.deleteMany({ where: { id: { in: alatIds } } });
        await prisma.ruangan.deleteMany({ where: { id: { in: roomIds } } });
      } finally {
        await prisma.$disconnect();
        await new Promise(resolve => server.close(resolve));
      }
    }
  });
}

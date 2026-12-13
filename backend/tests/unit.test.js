const test = require('node:test');
const assert = require('node:assert/strict');
const { ubahStatus } = require('../lib/status');
const { filterPeminjaman, rekapPeminjaman, ambilDashboard } = require('../lib/filter');

// Database tiruan khusus unit test. Bukan pengganti PostgreSQL.
function fixture({ proyektor = 2, failLog = false, room = true, items = true } = {}) {
  const initial = {
    alat: [{ id: 1, namaAlat: 'HDMI', stokTotal: 10, stokTersedia: 10 }, { id: 2, namaAlat: 'Proyektor', stokTotal: 2, stokTersedia: proyektor }],
    pinjam: [{ id: 1, kodePeminjaman: 'PJ-001', status: 'DIAJUKAN', ruanganId: room ? 1 : null, tanggalPinjam: '2026-12-15', jamMulai: '08:00', jamSelesai: '10:00', detailPeminjaman: items ? [{ alatId: 1, jumlah: 2 }, { alatId: 2, jumlah: 1 }] : [] }],
    logs: []
  };
  let state = structuredClone(initial);
  const db = {
    get state() { return state; },
    async $transaction(fn, options) {
      assert.equal(options.isolationLevel, 'Serializable');
      const work = structuredClone(state);
      const tx = {
        peminjaman: {
          async findUnique({ where, include }) {
            const p = work.pinjam.find(row => row.id === where.id);
            if (!p) return null;
            return include ? { ...p, detailPeminjaman: p.detailPeminjaman.map(d => ({ ...d, alat: { ...work.alat.find(a => a.id === d.alatId) } })) } : { ...p };
          },
          async findFirst({ where }) {
            return work.pinjam.find(p => p.id !== where.id.not && p.ruanganId === where.ruanganId && p.tanggalPinjam === where.tanggalPinjam && p.status === where.status && p.jamMulai < where.jamMulai.lt && p.jamSelesai > where.jamSelesai.gt) || null;
          },
          async updateMany({ where, data }) {
            const p = work.pinjam.find(row => row.id === where.id && row.status === where.status);
            if (!p) return { count: 0 };
            Object.assign(p, data); return { count: 1 };
          }
        },
        alat: {
          async updateMany({ where, data }) {
            const a = work.alat.find(row => row.id === where.id && row.stokTersedia >= where.stokTersedia.gte);
            if (!a) return { count: 0 };
            a.stokTersedia -= data.stokTersedia.decrement; return { count: 1 };
          },
          async update({ where, data }) {
            const a = work.alat.find(row => row.id === where.id);
            a.stokTersedia += data.stokTersedia.increment; return a;
          }
        },
        logAktivitas: { async create({ data }) { if (failLog) throw new Error('Log gagal'); work.logs.push(data); } }
      };
      const result = await fn(tx);
      state = work; // Commit hanya saat callback berhasil.
      return result;
    }
  };
  return db;
}
const stocks = db => db.state.alat.map(a => a.stokTersedia);
const status = db => db.state.pinjam[0].status;
function roomBooking(db, start, end) {
  db.state.pinjam.push({ id: 2, kodePeminjaman: 'PJ-002', status: 'DISETUJUI', ruanganId: 1, tanggalPinjam: '2026-12-15', jamMulai: start, jamSelesai: end, detailPeminjaman: [] });
}

test('setujui: stok dua alat berkurang, status dan log tersimpan', async () => {
  const db = fixture();
  await ubahStatus(db, '1', 'DISETUJUI');
  assert.deepEqual(stocks(db), [8, 1]); assert.equal(status(db), 'DISETUJUI');
  assert.equal(db.state.logs[0].statusLama, 'DIAJUKAN'); assert.equal(db.state.logs[0].statusBaru, 'DISETUJUI');
});
test('kembalikan: seluruh stok pulih dan log tercatat', async () => {
  const db = fixture(); await ubahStatus(db, 1, 'DISETUJUI'); await ubahStatus(db, 1, 'DIKEMBALIKAN');
  assert.deepEqual(stocks(db), [10, 2]); assert.equal(status(db), 'DIKEMBALIKAN'); assert.equal(db.state.logs.length, 2);
});
test('stok kedua habis: perubahan alat pertama ikut batal', async () => {
  const db = fixture({ proyektor: 0 }); const before = structuredClone(db.state);
  await assert.rejects(ubahStatus(db, 1, 'DISETUJUI'), /Stok Proyektor/); assert.deepEqual(db.state, before);
});
test('log gagal: stok dan status ikut batal', async () => {
  const db = fixture({ failLog: true }); const before = structuredClone(db.state);
  await assert.rejects(ubahStatus(db, 1, 'DISETUJUI'), /Log gagal/); assert.deepEqual(db.state, before);
});
test('persetujuan ganda tidak mengurangi stok dua kali', async () => {
  const db = fixture(); await ubahStatus(db, 1, 'DISETUJUI'); const before = structuredClone(db.state);
  await assert.rejects(ubahStatus(db, 1, 'DISETUJUI'), { statusCode: 409 }); assert.deepEqual(db.state, before);
});
test('pengembalian ganda tidak menambah stok dua kali', async () => {
  const db = fixture(); await ubahStatus(db, 1, 'DISETUJUI'); await ubahStatus(db, 1, 'DIKEMBALIKAN'); const before = structuredClone(db.state);
  await assert.rejects(ubahStatus(db, 1, 'DIKEMBALIKAN'), { statusCode: 409 }); assert.deepEqual(db.state, before);
});
test('penolakan mencatat alasan tanpa mengubah stok dan terkunci', async () => {
  const db = fixture(); await ubahStatus(db, 1, 'DITOLAK', 'Tidak tersedia');
  assert.equal(status(db), 'DITOLAK'); assert.deepEqual(stocks(db), [10, 2]); assert.equal(db.state.pinjam[0].alasanTolak, 'Tidak tersedia');
  await assert.rejects(ubahStatus(db, 1, 'DISETUJUI'), { statusCode: 409 });
});
test('status ilegal diajukan langsung kembali ditolak', async () => {
  await assert.rejects(ubahStatus(fixture(), 1, 'DIKEMBALIKAN'), { statusCode: 409 });
});
test('alasan penolakan kosong ditolak', async () => {
  await assert.rejects(ubahStatus(fixture(), 1, 'DITOLAK', '  '), { statusCode: 400 });
});
test('jadwal ruangan bertabrakan: stok/status tidak berubah', async () => {
  const db = fixture(); roomBooking(db, '09:00', '11:00'); const before = structuredClone(db.state);
  await assert.rejects(ubahStatus(db, 1, 'DISETUJUI'), /bentrok/); assert.deepEqual(db.state, before);
});
test('jadwal bersebelahan tepat 10:00 tidak bentrok', async () => {
  const db = fixture(); roomBooking(db, '10:00', '11:00'); await ubahStatus(db, 1, 'DISETUJUI'); assert.equal(status(db), 'DISETUJUI');
});
test('ruangan saja tanpa alat berhasil', async () => {
  const db = fixture({ items: false }); await ubahStatus(db, 1, 'DISETUJUI'); assert.deepEqual(stocks(db), [10, 2]);
});
test('alat saja berhasil', async () => {
  const db = fixture({ room: false }); await ubahStatus(db, 1, 'DISETUJUI'); assert.deepEqual(stocks(db), [8, 1]);
});
test('pengajuan tanpa ruangan dan alat ditolak', async () => {
  await assert.rejects(ubahStatus(fixture({ room: false, items: false }), 1, 'DISETUJUI'), { statusCode: 400 });
});
test('input ID/status salah serta ID tidak ditemukan', async () => {
  const db = fixture();
  for (const id of ['0', '-1', '1.5', 'abc', '2147483648', [1]]) await assert.rejects(ubahStatus(db, id, 'DISETUJUI'), { statusCode: 400 });
  await assert.rejects(ubahStatus(db, 1, 'SALAH'), { statusCode: 400 });
  await assert.rejects(ubahStatus(db, 999, 'DISETUJUI'), { statusCode: 404 });
});
test('konflik serializable P2034 menjadi HTTP 409', async () => {
  const db = { $transaction: async () => { throw Object.assign(new Error('conflict'), { code: 'P2034' }); } };
  await assert.rejects(ubahStatus(db, 1, 'DISETUJUI'), { statusCode: 409 });
});
test('filter search/status/jenis/kategori dapat digabung tanpa menimpa relasi', () => {
  const where = filterPeminjaman({ search: '  HDMI ', status: 'DIAJUKAN', jenisPeminjaman: 'keduanya', kategoriId: '2' });
  assert.equal(where.OR[0].namaPeminjam.contains, 'HDMI'); assert.equal(where.status, 'DIAJUKAN');
  assert.deepEqual(where.ruanganId, { not: null }); assert.deepEqual(where.detailPeminjaman, { some: {} });
  assert.equal(where.AND[0].detailPeminjaman.some.alat.alatKategori.some.kategoriId, 2);
});
test('filter invalid ditolak', () => {
  for (const q of [{ status: 'ABC' }, { jenisPeminjaman: 'lain' }, { kategoriId: '0' }, { search: ['a'] }]) assert.throws(() => filterPeminjaman(q), { statusCode: 400 });
});
test('dashboard menghitung semua 15 record tanpa skip/take', async () => {
  const rows = Array.from({ length: 15 }, (_, i) => ({ status: i < 7 ? 'DIAJUKAN' : 'DISETUJUI', ruanganId: i < 5 ? 1 : null, detailPeminjaman: i < 5 ? [] : [{ id: i }] }));
  const db = { peminjaman: { findMany: async args => { assert.ok(!('skip' in args)); assert.ok(!('take' in args)); assert.deepEqual(args.where, {}); return rows; } } };
  const r = await ambilDashboard(db, { page: 2, limit: 5 });
  assert.equal(r.total, 15); assert.equal(r.perStatus.DIAJUKAN, 7); assert.equal(r.perStatus.DISETUJUI, 8); assert.deepEqual(r.perJenis, { ruangan: 5, alat: 10, keduanya: 0 });
});
test('dashboard kosong memberi semua status dan jenis bernilai nol', () => {
  assert.deepEqual(rekapPeminjaman([]), { total: 0, perStatus: { DIAJUKAN: 0, DISETUJUI: 0, DITOLAK: 0, DIKEMBALIKAN: 0 }, perJenis: { ruangan: 0, alat: 0, keduanya: 0 } });
});
test('seed: 15 pengajuan, stok sesuai pinjaman aktif, log lengkap dan tidak menimpa', async () => {
  const seed = require('../prisma/seed');
  const state = { ruangan: [], kategori: [], alat: [], peminjaman: [], alatKategori: [], logAktivitas: [] };
  const tx = {};
  for (const [name, rows] of Object.entries(state)) {
    tx[name] = {
      count: async () => rows.length,
      create: async ({ data }) => { const row = { id: rows.length + 1, ...structuredClone(data) }; rows.push(row); return row; },
      createMany: async ({ data }) => { rows.push(...structuredClone(data)); return { count: data.length }; },
      update: async ({ where, data }) => { const row = rows.find(r => r.id === where.id); row.stokTersedia -= data.stokTersedia.decrement; return row; }
    };
  }
  const db = { $transaction: async fn => fn(tx) };
  await seed(db);
  const rows = state.peminjaman.map(p => ({ ...p, detailPeminjaman: p.detailPeminjaman?.create || [] }));
  assert.deepEqual(rekapPeminjaman(rows), { total: 15, perStatus: { DIAJUKAN: 6, DISETUJUI: 3, DITOLAK: 2, DIKEMBALIKAN: 4 }, perJenis: { ruangan: 6, alat: 5, keduanya: 4 } });
  assert.deepEqual(state.alat.map(a => a.stokTersedia), [10, 1, 2]);
  assert.equal(state.alatKategori.length, 5);
  for (const p of rows) {
    const logs = state.logAktivitas.filter(l => l.peminjamanId === p.id);
    assert.equal(logs[0].statusBaru, 'DIAJUKAN'); assert.equal(logs.at(-1).statusBaru, p.status);
    assert.ok(p.ruanganId || p.detailPeminjaman.length);
  }
  const before = structuredClone(state); await seed(db); assert.deepEqual(state, before);
});

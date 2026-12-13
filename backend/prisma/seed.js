async function seed(prisma) {
  await prisma.$transaction(async (tx) => {
    // Seed hanya untuk database kosong. Jangan timpa data kelompok.
    const counts = await Promise.all([
      tx.ruangan.count(), tx.kategori.count(), tx.alat.count(), tx.peminjaman.count()
    ]);
    if (counts.some(n => n > 0)) {
      console.log('Database sudah berisi data. Seed dilewati.');
      return;
    }
    const ruangA = await tx.ruangan.create({ data: { kodeRuangan: 'R-101', namaRuangan: 'Ruang Kelas 101', kapasitas: 40, lokasi: 'Lantai 1' } });
    const ruangB = await tx.ruangan.create({ data: { kodeRuangan: 'R-201', namaRuangan: 'Ruang Rapat', kapasitas: 20, lokasi: 'Lantai 2' } });
    const multimedia = await tx.kategori.create({ data: { namaKategori: 'Multimedia' } });
    const kabel = await tx.kategori.create({ data: { namaKategori: 'Kabel' } });
    const rapat = await tx.kategori.create({ data: { namaKategori: 'Perlengkapan Rapat' } });
    const hdmi = await tx.alat.create({ data: { kodeAlat: 'HDMI-01', namaAlat: 'Kabel HDMI', stokTotal: 10, stokTersedia: 10 } });
    const proyektor = await tx.alat.create({ data: { kodeAlat: 'PRJ-01', namaAlat: 'Proyektor', stokTotal: 2, stokTersedia: 2 } });
    const speaker = await tx.alat.create({ data: { kodeAlat: 'SPK-01', namaAlat: 'Speaker', stokTotal: 3, stokTersedia: 3 } });
    await tx.alatKategori.createMany({ data: [
      { alatId: hdmi.id, kategoriId: multimedia.id }, { alatId: hdmi.id, kategoriId: kabel.id },
      { alatId: proyektor.id, kategoriId: multimedia.id }, { alatId: proyektor.id, kategoriId: rapat.id },
      { alatId: speaker.id, kategoriId: rapat.id }
    ] });

    // Masing-masing baris: status, ruangan, hari Desember 2026, jam, daftar alat.
    const contoh = [
      ['DIAJUKAN', ruangA, 15, '08:00', '10:00', [[hdmi, 2], [proyektor, 1]]],
      ['DIAJUKAN', null, 15, '09:00', '11:00', [[hdmi, 1], [proyektor, 2]]],
      ['DIAJUKAN', ruangB, 15, '09:00', '10:30', []],
      ['DISETUJUI', ruangB, 15, '08:00', '10:00', [[speaker, 1]]],
      ['DISETUJUI', null, 15, '10:00', '12:00', [[proyektor, 1]]],
      ['DISETUJUI', ruangA, 16, '08:00', '10:00', []],
      ['DITOLAK', ruangA, 14, '08:00', '09:00', []],
      ['DITOLAK', null, 14, '09:00', '10:00', [[hdmi, 3]]],
      ['DIKEMBALIKAN', ruangA, 10, '08:00', '10:00', [[proyektor, 1]]],
      ['DIKEMBALIKAN', null, 10, '10:00', '12:00', [[speaker, 2]]],
      ['DIKEMBALIKAN', ruangB, 11, '08:00', '10:00', []],
      ['DIAJUKAN', null, 17, '08:00', '10:00', [[speaker, 1]]],
      ['DIAJUKAN', ruangA, 17, '10:00', '11:00', []],
      ['DIKEMBALIKAN', ruangB, 12, '08:00', '09:00', [[hdmi, 2]]],
      ['DIAJUKAN', ruangB, 15, '10:00', '11:00', []]
    ];
    for (let i = 0; i < contoh.length; i++) {
      const [status, ruang, hari, jamMulai, jamSelesai, items] = contoh[i];
      const kodePeminjaman = `PJ-${String(i + 1).padStart(3, '0')}`;
      const pinjam = await tx.peminjaman.create({ data: {
        kodePeminjaman, namaPeminjam: `Mahasiswa ${i + 1}`, nrpNip: `502600${String(i + 1).padStart(4, '0')}`,
        keperluan: ['Diskusi kelompok', 'Presentasi', 'Rapat kegiatan'][i % 3],
        tanggalPinjam: new Date(Date.UTC(2026, 11, hari)), jamMulai, jamSelesai,
        ruanganId: ruang ? ruang.id : null, status,
        alasanTolak: status === 'DITOLAK' ? 'Fasilitas tidak tersedia.' : null,
        ...(items.length ? { detailPeminjaman: { create: items.map(([alat, jumlah]) => ({ alatId: alat.id, jumlah })) } } : {})
      } });
      const logs = [{ aksi: 'AJUKAN', statusLama: null, statusBaru: 'DIAJUKAN', keterangan: 'Pengajuan dibuat.' }];
      if (status === 'DITOLAK') logs.push({ aksi: 'TOLAK', statusLama: 'DIAJUKAN', statusBaru: status, keterangan: 'Fasilitas tidak tersedia.' });
      if (['DISETUJUI', 'DIKEMBALIKAN'].includes(status)) logs.push({ aksi: 'SETUJUI', statusLama: 'DIAJUKAN', statusBaru: 'DISETUJUI', keterangan: 'Pengajuan disetujui.' });
      if (status === 'DIKEMBALIKAN') logs.push({ aksi: 'KEMBALIKAN', statusLama: 'DISETUJUI', statusBaru: status, keterangan: 'Peminjaman selesai.' });
      await tx.logAktivitas.createMany({ data: logs.map(log => ({ peminjamanId: pinjam.id, ...log })) });
      if (status === 'DISETUJUI') {
        for (const [alat, jumlah] of items) await tx.alat.update({ where: { id: alat.id }, data: { stokTersedia: { decrement: jumlah } } });
      }
    }
    console.log('Seed selesai: 15 pengajuan, 2 ruangan, 3 alat, 3 kategori.');
  }, { isolationLevel: 'Serializable', maxWait: 10000, timeout: 60000 });
}
if (require.main === module) {
  const prisma = require('../db');
  seed(prisma).catch(error => { console.error(error); process.exitCode = 1; }).finally(() => prisma.$disconnect());
}
module.exports = seed;

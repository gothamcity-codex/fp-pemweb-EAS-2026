const express = require('express');
const prisma = require('../db');
const router = express.Router();

router.get('/ruangan', async (req, res, next) => {
  try {
    const data = await prisma.ruangan.findMany({
      orderBy: { namaRuangan: 'asc' },
    });
    res.json({ data });
  } catch (error) {
    next(error);
  }
});

router.get('/alat', async (req, res, next) => {
  try {
    const data = await prisma.alat.findMany({
      include: {
        alatKategori: {
          include: { kategori: true },
        },
      },
      orderBy: { namaAlat: 'asc' },
    });
    res.json({ data });
  } catch (error) {
    next(error);
  }
});

router.get('/kategori', async (req, res, next) => {
  try {
    const data = await prisma.kategori.findMany({
      orderBy: { namaKategori: 'asc' },
    });
    res.json({ data });
  } catch (error) {
    next(error);
  }
});

require('../lib/anggota3').registerMaster(router, prisma);

module.exports = router;

const express = require('express');
const prisma = require('../db');
const { ubahStatus, idValid, gagal } = require('../lib/status');
const { filterPeminjaman } = require('../lib/filter');
const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const {
      search = '',
      status = '',
      jenisPeminjaman = '',
      kategoriId = '',
      sortBy = 'createdAt',
      order = 'desc',
      page = '1',
      limit = '5',
    } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(50, parseInt(limit, 10) || 5));
    const skip = (pageNum - 1) * limitNum;

    const where = filterPeminjaman({ search, status, jenisPeminjaman, kategoriId });

    const allowedSort = ['createdAt', 'tanggalPinjam', 'namaPeminjam', 'kodePeminjaman', 'status'];
    const sortField = allowedSort.includes(sortBy) ? sortBy : 'createdAt';
    const sortOrder = order === 'asc' ? 'asc' : 'desc';

    const [data, total] = await Promise.all([
      prisma.peminjaman.findMany({
        where,
        include: {
          ruangan: true,
          detailPeminjaman: {
            include: {
              alat: {
                include: {
                  alatKategori: { include: { kategori: true } },
                },
              },
            },
          },
        },
        orderBy: [{ [sortField]: sortOrder }, { id: sortOrder }],
        skip,
        take: limitNum,
      }),
      prisma.peminjaman.count({ where }),
    ]);

    res.json({
      data,
      meta: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    });
  } catch (error) {
    next(error);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    if (!idValid(req.params.id)) {
      gagal('ID peminjaman tidak valid.', 400);
    }
    const id = Number(req.params.id);

    const data = await prisma.peminjaman.findUnique({
      where: { id },
      include: {
        ruangan: true,
        detailPeminjaman: {
          include: {
            alat: {
              include: {
                alatKategori: { include: { kategori: true } },
              },
            },
          },
        },
        logAktivitas: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!data) {
      gagal('Data peminjaman tidak ditemukan.', 404);
    }

    res.json({ data });
  } catch (error) {
    next(error);
  }
});

router.patch('/:id/status', async (req, res, next) => {
  try {
    const { status, alasanTolak } = req.body || {};
    const data = await ubahStatus(prisma, req.params.id, status, alasanTolak);
    res.json({ message: 'Status berhasil diperbarui.', data });
  } catch (error) {
    next(error);
  }
});

require('../lib/anggota3').registerPeminjaman(router, prisma);

module.exports = router;

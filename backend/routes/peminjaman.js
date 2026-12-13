const express = require('express');
const prisma = require('../db');
const { ubahStatus } = require('../lib/status');
const router = express.Router();

router.patch('/:id/status', async (req, res, next) => {
  try {
    const { status, alasanTolak } = req.body || {};
    const data = await ubahStatus(prisma, req.params.id, status, alasanTolak);
    res.json({ message: 'Status berhasil diperbarui.', data });
  } catch (error) {
    next(error);
  }
});

// Anggota 2: tambahkan GET list dan detail. Anggota 3: POST, PUT, DELETE.
module.exports = router;

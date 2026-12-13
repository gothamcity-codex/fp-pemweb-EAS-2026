const express = require('express');
const prisma = require('../db');
const { ambilDashboard } = require('../lib/filter');
const { STATUS } = require('../lib/status');
const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    res.json({
      data: await ambilDashboard(prisma, req.query),
      filters: {
        status: STATUS.map(value => ({ value, label: value[0] + value.slice(1).toLowerCase() })),
        jenis: [
          { value: 'ruangan', label: 'Ruangan saja' },
          { value: 'alat', label: 'Alat saja' },
          { value: 'keduanya', label: 'Ruangan dan alat' }
        ]
      }
    });
  } catch (error) {
    next(error);
  }
});
module.exports = router;

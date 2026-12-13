const express = require('express');
const cors = require('cors');
const prisma = require('./db');
const app = express();

// Aplikasi demo lokal. Tidak memakai autentikasi sesuai scope kelompok.
app.use(cors({ origin: /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/ }));
app.use(express.json());

app.get('/api/health', async (req, res, next) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ message: 'Backend dan database terhubung.' });
  } catch (error) {
    next(error);
  }
});
app.use('/api/peminjaman', require('./routes/peminjaman'));
app.use('/api/dashboard', require('./routes/dashboard'));
// Anggota 2/3: daftarkan router master di sini.

app.use((req, res) => res.status(404).json({ message: 'Endpoint tidak ditemukan.' }));
app.use((error, req, res, _next) => {
  const status = error.statusCode || error.status || 500;
  if (status >= 500) console.error(error);
  res.status(status).json({ message: status >= 500 ? 'Terjadi kesalahan pada server.' : error.message });
});

module.exports = app;

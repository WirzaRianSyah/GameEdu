import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import pool from './config/db.js';
import kuisRoutes from './routes/kuis.routes.js';
import soalRoutes from './routes/soal.routes.js';
import kelasRoutes from './routes/kelas.routes.js';
import siswaRoutes from './routes/siswa.routes.js';
import sesiRoutes from './routes/sesi.routes.js';
import authRoutes from './routes/auth.routes.js';
import { errorHandler } from './middleware/errorHandler.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || '*',
  })
);
app.use(express.json());

// Cek kesehatan server & koneksi database
app.get('/api/health', async (req, res, next) => {
  try {
    await pool.query('SELECT 1');
    res.json({ data: { status: 'ok' }, pesan: 'API dan MySQL terhubung' });
  } catch (err) {
    next(err);
  }
});

// Routes utama
app.use('/api/kuis', kuisRoutes);
app.use('/api/soal', soalRoutes);
app.use('/api/kelas', kelasRoutes);
app.use('/api/siswa', siswaRoutes);
app.use('/api/sesi', sesiRoutes);
app.use('/api/auth', authRoutes);

// Alamat /api yang tidak ada
app.use('/api', (req, res) => {
  res.status(404).json({ data: null, pesan: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan` });
});

// Error handler di paling akhir
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server DOLAN API berjalan di http://localhost:${PORT}`);
});
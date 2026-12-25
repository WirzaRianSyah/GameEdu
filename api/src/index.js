import http from 'node:http';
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
import guruRoutes from './routes/guru.routes.js';
import laporanRoutes from './routes/laporan.routes.js';
import mobileRoutes from './routes/mobile.routes.js';
import { authGuru } from './middleware/authGuru.js';
import { errorHandler } from './middleware/errorHandler.js';
import { pasangRealtime } from './realtime/index.js';
import { alamatLan } from './realtime/state.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || '*',
  })
);
app.use(express.json());

// Cek kesehatan server & koneksi database (terbuka)
app.get('/api/health', async (req, res, next) => {
  try {
    await pool.query('SELECT 1');
    res.json({ data: { status: 'ok' }, pesan: 'API dan MySQL terhubung' });
  } catch (err) {
    next(err);
  }
});

// Auth (login & status pairing tanpa token; POST pairing memakai authGuru di dalam auth.routes.js)
app.use('/api/auth', authRoutes);

// Aplikasi Mobile Siswa (authSiswa dipasang di dalam mobile.routes.js, kecuali /masuk)
app.use('/api/mobile', mobileRoutes);

// Routes utama wajib autentikasi guru / smartboard
app.use('/api/kuis', authGuru, kuisRoutes);
app.use('/api/soal', authGuru, soalRoutes);
app.use('/api/kelas', authGuru, kelasRoutes);
app.use('/api/siswa', authGuru, siswaRoutes);
app.use('/api/sesi', authGuru, sesiRoutes);
app.use('/api/laporan', authGuru, laporanRoutes);
app.use('/api/guru', authGuru, guruRoutes);

// Alamat /api yang tidak ada
app.use('/api', (req, res) => {
  res.status(404).json({ data: null, pesan: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan` });
});

// Error handler di paling akhir
app.use(errorHandler);

// HTTP server dipakai bersama Express dan Socket.io (port yang sama)
const server = http.createServer(app);
pasangRealtime(server, { corsOrigin: process.env.CORS_ORIGIN || '*' });

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Server DOLAN API + Socket.io berjalan di http://localhost:${PORT}`);
  for (const ip of alamatLan()) {
    console.log(`Dari HP: API http://${ip}:${PORT}/api | halaman siswa http://${ip}:5173/main`);
  }
});

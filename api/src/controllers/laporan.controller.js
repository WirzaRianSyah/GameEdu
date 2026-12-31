import * as Laporan from '../models/laporan.model.js';
import * as Kelas from '../models/kelas.model.js';
import * as Sesi from '../models/sesi.model.js';
import { guruIdFilter } from '../utils/http.js';

// GET /api/laporan/kelas/:id
export async function perKelas(req, res, next) {
  try {
    const kelas = await Kelas.ambilKelasById(req.params.id);
    if (!kelas || kelas.guru_id !== guruIdFilter(req)) {
      return res.status(404).json({ data: null, pesan: 'Kelas tidak ditemukan' });
    }

    const data = await Laporan.laporanKelas(req.params.id);
    res.json({ data, pesan: 'Laporan kelas berhasil diambil' });
  } catch (err) {
    next(err);
  }
}

// GET /api/laporan/sesi/:id
export async function perSesi(req, res, next) {
  try {
    const sesi = await Sesi.ambilSesiById(req.params.id);
    if (!sesi || sesi.guru_id !== guruIdFilter(req)) {
      return res.status(404).json({ data: null, pesan: 'Sesi tidak ditemukan' });
    }

    const data = await Laporan.laporanSesi(req.params.id);
    res.json({ data, pesan: 'Laporan sesi berhasil diambil' });
  } catch (err) {
    next(err);
  }
}

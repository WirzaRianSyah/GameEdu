import * as Kelas from '../models/kelas.model.js';
import * as Siswa from '../models/siswa.model.js';
import pool from '../config/db.js';
import { buatError, guruIdFilter, guruIdBuat, kosong } from '../utils/http.js';

// Ambil kelas, pastikan ada dan milik guru yang login. Dipakai juga oleh siswa.controller.js
export async function cariKelasMilik(req, id) {
  const kelas = await Kelas.ambilKelasById(id);
  const guruId = guruIdFilter(req);
  if (!kelas || (guruId && kelas.guru_id !== guruId)) {
    throw buatError(404, 'Kelas tidak ditemukan');
  }
  return kelas;
}

function validasiKelas(body, wajibSemua) {
  const { nama, tahun_ajaran } = body;
  if (wajibSemua || nama !== undefined) {
    if (kosong(nama)) return 'Nama kelas wajib diisi';
    if (nama.trim().length > 40) return 'Nama kelas maksimal 40 karakter';
  }
  if (wajibSemua || tahun_ajaran !== undefined) {
    if (kosong(tahun_ajaran)) return 'Tahun ajaran wajib diisi';
    if (!/^\d{4}\/\d{4}$/.test(tahun_ajaran.trim())) return 'Format tahun ajaran harus seperti 2026/2027';
  }
  return null;
}

// GET /api/kelas
export async function index(req, res, next) {
  try {
    const data = await Kelas.ambilSemuaKelas(guruIdFilter(req));
    res.json({ data, pesan: 'Daftar kelas berhasil diambil' });
  } catch (err) {
    next(err);
  }
}

// GET /api/kelas/:id
export async function show(req, res, next) {
  try {
    const data = await cariKelasMilik(req, req.params.id);
    res.json({ data, pesan: 'Detail kelas berhasil diambil' });
  } catch (err) {
    next(err);
  }
}

// POST /api/kelas  — kode_gabung dibuat otomatis
export async function store(req, res, next) {
  try {
    const salah = validasiKelas(req.body, true);
    if (salah) return res.status(400).json({ data: null, pesan: salah });

    const data = await Kelas.buatKelas({ ...req.body, guru_id: guruIdBuat(req) });
    res.status(201).json({ data, pesan: 'Kelas berhasil dibuat' });
  } catch (err) {
    next(err);
  }
}

// PUT /api/kelas/:id  — kode_gabung tidak bisa diubah
export async function update(req, res, next) {
  try {
    await cariKelasMilik(req, req.params.id);
    const salah = validasiKelas(req.body, false);
    if (salah) return res.status(400).json({ data: null, pesan: salah });

    const data = await Kelas.ubahKelas(req.params.id, req.body);
    res.json({ data, pesan: 'Kelas berhasil diperbarui' });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/kelas/:id  — siswa & sesi di kelas ini ikut terhapus (ON DELETE CASCADE)
export async function destroy(req, res, next) {
  try {
    await cariKelasMilik(req, req.params.id);
    const [[{ berlangsung }]] = await pool.query(
      "SELECT COUNT(*) AS berlangsung FROM sesi WHERE kelas_id = ? AND status = 'berlangsung'",
      [req.params.id]
    );
    if (Number(berlangsung) > 0) {
      return res.status(409).json({ data: null, pesan: 'Kelas sedang memakai sesi yang berlangsung, selesaikan sesinya dulu' });
    }
    await Kelas.hapusKelas(req.params.id);
    res.json({ data: { id: Number(req.params.id) }, pesan: 'Kelas berhasil dihapus' });
  } catch (err) {
    next(err);
  }
}

// GET /api/kelas/:id/siswa?q=rara&tim=A
export async function daftarSiswa(req, res, next) {
  try {
    await cariKelasMilik(req, req.params.id);
    const tim = req.query.tim ? String(req.query.tim).toUpperCase() : null;
    if (tim && !Siswa.TIM_VALID.includes(tim)) {
      return res.status(400).json({ data: null, pesan: 'Filter tim harus A, B, C, atau D' });
    }
    const data = await Siswa.ambilSiswaKelas(req.params.id, { q: req.query.q, tim });
    res.json({ data, pesan: 'Daftar siswa berhasil diambil' });
  } catch (err) {
    next(err);
  }
}

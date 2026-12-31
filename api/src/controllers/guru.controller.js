import bcrypt from 'bcryptjs';
import * as Guru from '../models/guru.model.js';
import { kosong } from '../utils/http.js';

const FORMAT_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// GET /api/guru/profil
export async function showProfil(req, res, next) {
  try {
    const guru = await Guru.ambilGuruById(req.guru.id);
    if (!guru) {
      return res.status(404).json({ data: null, pesan: 'Guru tidak ditemukan' });
    }
    res.json({ data: guru, pesan: 'Profil guru berhasil diambil' });
  } catch (err) {
    next(err);
  }
}

// PUT /api/guru/profil  — boleh mengirim sebagian kolom
export async function updateProfil(req, res, next) {
  try {
    const { nama, mapel, sekolah, email } = req.body;
    const bersih = {};

    if (nama !== undefined) {
      if (kosong(nama) || String(nama).trim().length < 3 || String(nama).trim().length > 100) {
        return res.status(400).json({ data: null, pesan: 'Nama guru harus 3–100 karakter' });
      }
      bersih.nama = String(nama).trim();
    }

    if (mapel !== undefined) {
      if (kosong(mapel) || String(mapel).trim().length > 60) {
        return res.status(400).json({ data: null, pesan: 'Mata pelajaran wajib diisi (maksimal 60 karakter)' });
      }
      bersih.mapel = String(mapel).trim();
    }

    if (sekolah !== undefined) {
      if (kosong(sekolah) || String(sekolah).trim().length > 120) {
        return res.status(400).json({ data: null, pesan: 'Nama sekolah wajib diisi (maksimal 120 karakter)' });
      }
      bersih.sekolah = String(sekolah).trim();
    }

    if (email !== undefined) {
      const emailTrim = String(email ?? '').trim().toLowerCase();
      if (!emailTrim || emailTrim.length > 120 || !FORMAT_EMAIL.test(emailTrim)) {
        return res.status(400).json({ data: null, pesan: 'Format email tidak valid' });
      }
      const dipakai = await Guru.cekEmailDipakaiLain(emailTrim, req.guru.id);
      if (dipakai) {
        return res.status(409).json({ data: null, pesan: 'Email sudah dipakai guru lain' });
      }
      bersih.email = emailTrim;
    }

    const data = await Guru.ubahProfil(req.guru.id, bersih);
    res.json({ data, pesan: 'Profil guru berhasil diperbarui' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ data: null, pesan: 'Email sudah dipakai guru lain' });
    }
    next(err);
  }
}

// PUT /api/guru/password
export async function updatePassword(req, res, next) {
  try {
    const { password_lama, password_baru } = req.body;

    if (kosong(password_lama)) {
      return res.status(400).json({ data: null, pesan: 'Password lama wajib diisi' });
    }
    if (typeof password_baru !== 'string' || password_baru.length < 8) {
      return res.status(400).json({ data: null, pesan: 'Password baru minimal 8 karakter' });
    }

    const hashLama = await Guru.ambilPasswordHash(req.guru.id);
    if (!hashLama) {
      return res.status(404).json({ data: null, pesan: 'Guru tidak ditemukan' });
    }

    const cocok = await bcrypt.compare(String(password_lama), hashLama);
    if (!cocok) {
      return res.status(400).json({ data: null, pesan: 'Password lama salah' });
    }

    const hashBaru = await bcrypt.hash(password_baru, 10);
    await Guru.ubahPassword(req.guru.id, hashBaru);

    res.json({ data: { id: req.guru.id }, pesan: 'Password berhasil diperbarui' });
  } catch (err) {
    next(err);
  }
}

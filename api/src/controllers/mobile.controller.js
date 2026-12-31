import jwt from 'jsonwebtoken';
import * as Mobile from '../models/mobile.model.js';
import { kosong } from '../utils/http.js';

// POST /api/mobile/masuk
export async function masuk(req, res, next) {
  try {
    const kodeKelas = String(req.body?.kodeKelas ?? req.body?.kode_kelas ?? '').trim();
    const nis = String(req.body?.nis ?? '').trim();

    if (!kodeKelas || !nis) {
      return res.status(400).json({ data: null, pesan: 'kodeKelas dan nis wajib diisi' });
    }

    const hasil = await Mobile.masukSiswa(kodeKelas, nis);
    if (!hasil) {
      return res.status(404).json({ data: null, pesan: 'Kode kelas atau NIS tidak ditemukan' });
    }

    const { kelas, siswa } = hasil;
    const timInfo = Mobile.TIM_RESMI[siswa.tim_default] || Mobile.TIM_RESMI.A;

    const token = jwt.sign(
      { siswa_id: siswa.id, kelas_id: kelas.id, peran: 'siswa' },
      process.env.JWT_SECRET,
      { expiresIn: '30d' }
    );

    res.json({
      data: {
        token,
        siswa: {
          id: siswa.id,
          nama: siswa.nama,
          nis: siswa.nis,
          kelas: kelas.nama,
          kelas_id: kelas.id,
          tim: siswa.tim_default,
          tim_nama: timInfo.nama,
          tim_warna: timInfo.warna,
        },
      },
      pesan: 'Berhasil masuk',
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/mobile/beranda
export async function beranda(req, res, next) {
  try {
    const data = await Mobile.ambilBerandaSiswa(req.siswa.id, req.siswa.kelas_id);
    res.json({ data, pesan: 'Data beranda siswa berhasil diambil' });
  } catch (err) {
    next(err);
  }
}

// POST /api/mobile/sesi/gabung
export async function gabungSesi(req, res, next) {
  try {
    const kodeRoom = String(req.body?.kodeRoom ?? req.body?.kode_room ?? '').trim();
    if (kosong(kodeRoom)) {
      return res.status(400).json({ data: null, pesan: 'kodeRoom wajib diisi' });
    }

    const hasil = await Mobile.gabungSesiSiswa(req.siswa.id, req.siswa.kelas_id, kodeRoom);
    if (hasil.errorStatus) {
      return res.status(hasil.errorStatus).json({ data: null, pesan: hasil.errorPesan });
    }

    res.json({ data: hasil.sesi, pesan: 'Berhasil bergabung ke sesi' });
  } catch (err) {
    next(err);
  }
}

// GET /api/mobile/latihan
export async function daftarLatihan(req, res, next) {
  try {
    const data = await Mobile.ambilDaftarLatihan(req.siswa.id, req.siswa.kelas_id);
    res.json({ data, pesan: 'Daftar latihan berhasil diambil' });
  } catch (err) {
    next(err);
  }
}

// POST /api/mobile/latihan/:kuisId/mulai
export async function mulaiLatihan(req, res, next) {
  try {
    const hasil = await Mobile.mulaiLatihan(req.siswa.id, req.siswa.kelas_id, req.params.kuisId);
    if (hasil.errorStatus) {
      return res.status(hasil.errorStatus).json({ data: null, pesan: hasil.errorPesan });
    }
    res.status(201).json({ data: hasil.data, pesan: 'Latihan dimulai' });
  } catch (err) {
    next(err);
  }
}

// POST /api/mobile/latihan/percobaan/:id/jawab
export async function jawabLatihan(req, res, next) {
  try {
    const soalId = req.body?.soalId ?? req.body?.soal_id;
    const opsiId = req.body?.opsiId ?? req.body?.opsi_id;
    const isian = req.body?.isian;
    const yakin = req.body?.yakin;
    const waktuMs = req.body?.waktuMs ?? req.body?.waktu_ms;

    if (!soalId) {
      return res.status(400).json({ data: null, pesan: 'soalId wajib diisi' });
    }

    const hasil = await Mobile.jawabLatihan(req.siswa.id, req.params.id, {
      soalId: Number(soalId),
      opsiId,
      isian,
      yakin,
      waktuMs,
    });
    if (hasil.errorStatus) {
      return res.status(hasil.errorStatus).json({ data: null, pesan: hasil.errorPesan });
    }

    res.json({
      data: hasil.data,
      pesan: hasil.data.benar ? 'Jawaban benar' : 'Jawaban salah',
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/mobile/latihan/percobaan/:id/hasil
export async function hasilLatihan(req, res, next) {
  try {
    const hasil = await Mobile.hasilLatihan(req.siswa.id, req.params.id);
    if (hasil.errorStatus) {
      return res.status(hasil.errorStatus).json({ data: null, pesan: hasil.errorPesan });
    }
    res.json({ data: hasil.data, pesan: 'Hasil latihan berhasil diambil' });
  } catch (err) {
    next(err);
  }
}

// GET /api/mobile/peringkat?periode=minggu|semua
export async function peringkat(req, res, next) {
  try {
    const periode = req.query.periode === 'minggu' ? 'minggu' : 'semua';
    const data = await Mobile.ambilPeringkatKelas(req.siswa.id, req.siswa.kelas_id, periode);
    res.json({ data, pesan: 'Peringkat kelas berhasil diambil' });
  } catch (err) {
    next(err);
  }
}

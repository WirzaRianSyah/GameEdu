import * as Soal from '../models/soal.model.js';
import pool from '../config/db.js';
import { buatError, guruIdFilter, kosong } from '../utils/http.js';

const TIPE_VALID = ['pg', 'bs', 'isian'];
const BLOOM_VALID = ['C1', 'C2', 'C3', 'C4', 'C5', 'C6'];
const KESULITAN_VALID = ['mudah', 'sedang', 'sulit'];

async function cekKuisMilik(kuisId, guruId) {
  const [[kuis]] = await pool.query('SELECT id, guru_id FROM kuis WHERE id = ?', [kuisId]);
  if (!kuis || kuis.guru_id !== guruId) {
    throw buatError(404, 'Kuis tidak ditemukan');
  }
  return kuis;
}

function validasiOpsi(tipe, opsi) {
  const daftar = Array.isArray(opsi) ? opsi : [];
  const jumlahKunci = daftar.filter((o) => Boolean(o?.is_kunci ?? o?.kunci)).length;
  if (jumlahKunci !== 1) {
    return 'Harus ada tepat satu kunci jawaban';
  }
  if (tipe === 'pg') {
    if (daftar.length < 2 || daftar.some((o) => kosong(o?.teks))) {
      return 'Opsi pilihan ganda harus memiliki teks jawaban yang lengkap';
    }
  }
  if (tipe === 'isian') {
    const kunci = daftar.find((o) => Boolean(o?.is_kunci ?? o?.kunci));
    if (!kunci || kosong(kunci.teks)) {
      return 'Jawaban benar untuk soal isian wajib diisi';
    }
  }
  return null;
}

export async function index(req, res, next) {
  try {
    const guruId = guruIdFilter(req);
    const { kuis_id } = req.query;
    if (kuis_id !== undefined && kuis_id !== '') {
      await cekKuisMilik(kuis_id, guruId);
    }
    const daftarSoal = await Soal.ambilSemuaSoal(kuis_id, guruId);
    res.json({
      data: daftarSoal,
      pesan: 'Daftar soal berhasil diambil',
    });
  } catch (err) {
    next(err);
  }
}

export async function show(req, res, next) {
  try {
    const soal = await Soal.ambilSoalById(req.params.id);
    if (!soal) {
      return res.status(404).json({ data: null, pesan: 'Soal tidak ditemukan' });
    }
    await cekKuisMilik(soal.kuis_id, guruIdFilter(req));
    res.json({
      data: soal,
      pesan: 'Detail soal berhasil diambil',
    });
  } catch (err) {
    next(err);
  }
}

export async function store(req, res, next) {
  try {
    const { kuis_id, teks, tipe = 'pg', bloom, kesulitan, durasi_detik, opsi } = req.body;

    if (!kuis_id || kosong(teks)) {
      return res.status(400).json({
        data: null,
        pesan: 'kuis_id dan teks soal wajib diisi',
      });
    }

    await cekKuisMilik(kuis_id, guruIdFilter(req));

    if (!TIPE_VALID.includes(tipe)) {
      return res.status(400).json({
        data: null,
        pesan: "Tipe soal harus salah satu dari: 'pg', 'bs', 'isian'",
      });
    }
    if (bloom !== undefined && !BLOOM_VALID.includes(bloom)) {
      return res.status(400).json({ data: null, pesan: 'Level Bloom harus C1 sampai C6' });
    }
    if (kesulitan !== undefined && !KESULITAN_VALID.includes(kesulitan)) {
      return res.status(400).json({ data: null, pesan: "Kesulitan harus 'mudah', 'sedang', atau 'sulit'" });
    }
    if (durasi_detik !== undefined && (Number(durasi_detik) < 5 || Number(durasi_detik) > 300 || Number.isNaN(Number(durasi_detik)))) {
      return res.status(400).json({ data: null, pesan: 'Durasi soal harus antara 5 sampai 300 detik' });
    }

    // Semua tipe (pg, bs, isian) wajib memiliki tepat satu kunci jawaban
    const salahOpsi = validasiOpsi(tipe, opsi);
    if (salahOpsi) {
      return res.status(400).json({ data: null, pesan: salahOpsi });
    }

    const soal = await Soal.simpanSoal({ ...req.body, teks: String(teks).trim() });
    res.status(201).json({ data: soal, pesan: 'Soal tersimpan' });
  } catch (err) {
    next(err);
  }
}

export async function update(req, res, next) {
  try {
    const guruId = guruIdFilter(req);
    const existing = await Soal.ambilSoalById(req.params.id);
    if (!existing) {
      return res.status(404).json({ data: null, pesan: 'Soal tidak ditemukan' });
    }
    await cekKuisMilik(existing.kuis_id, guruId);

    const { kuis_id, teks, tipe, bloom, kesulitan, durasi_detik, opsi } = req.body;

    if (kuis_id !== undefined) {
      await cekKuisMilik(kuis_id, guruId);
    }
    if (teks !== undefined && kosong(teks)) {
      return res.status(400).json({ data: null, pesan: 'Teks soal tidak boleh kosong' });
    }
    if (tipe !== undefined && !TIPE_VALID.includes(tipe)) {
      return res.status(400).json({
        data: null,
        pesan: "Tipe soal harus salah satu dari: 'pg', 'bs', 'isian'",
      });
    }
    if (bloom !== undefined && !BLOOM_VALID.includes(bloom)) {
      return res.status(400).json({ data: null, pesan: 'Level Bloom harus C1 sampai C6' });
    }
    if (kesulitan !== undefined && !KESULITAN_VALID.includes(kesulitan)) {
      return res.status(400).json({ data: null, pesan: "Kesulitan harus 'mudah', 'sedang', atau 'sulit'" });
    }
    if (durasi_detik !== undefined && (Number(durasi_detik) < 5 || Number(durasi_detik) > 300 || Number.isNaN(Number(durasi_detik)))) {
      return res.status(400).json({ data: null, pesan: 'Durasi soal harus antara 5 sampai 300 detik' });
    }

    const tipeAkhir = tipe ?? existing.tipe;
    if (opsi !== undefined || (tipe !== undefined && tipe !== existing.tipe)) {
      const salahOpsi = validasiOpsi(tipeAkhir, opsi);
      if (salahOpsi) {
        return res.status(400).json({ data: null, pesan: salahOpsi });
      }
    }

    const updated = await Soal.ubahSoal(req.params.id, {
      ...req.body,
      teks: teks !== undefined ? String(teks).trim() : undefined,
    });
    res.json({ data: updated, pesan: 'Soal berhasil diperbarui' });
  } catch (err) {
    next(err);
  }
}

export async function destroy(req, res, next) {
  try {
    const existing = await Soal.ambilSoalById(req.params.id);
    if (!existing) {
      return res.status(404).json({ data: null, pesan: 'Soal tidak ditemukan' });
    }
    await cekKuisMilik(existing.kuis_id, guruIdFilter(req));

    await Soal.hapusSoal(req.params.id);
    res.json({ data: { id: Number(req.params.id) }, pesan: 'Soal berhasil dihapus' });
  } catch (err) {
    next(err);
  }
}

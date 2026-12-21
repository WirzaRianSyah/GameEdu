import * as Kuis from '../models/kuis.model.js';
import { guruIdBuat, guruIdFilter, kosong } from '../utils/http.js';

const STATUS_VALID = ['draf', 'siap'];

export async function index(req, res, next) {
  try {
    const data = await Kuis.ambilSemuaKuis(guruIdFilter(req));
    res.json({ data, pesan: 'Daftar kuis berhasil diambil' });
  } catch (err) {
    next(err);
  }
}

export async function show(req, res, next) {
  try {
    const kuis = await Kuis.ambilKuisById(req.params.id);
    if (!kuis || kuis.guru_id !== guruIdFilter(req)) {
      return res.status(404).json({ data: null, pesan: 'Kuis tidak ditemukan' });
    }
    res.json({ data: kuis, pesan: 'Detail kuis berhasil diambil' });
  } catch (err) {
    next(err);
  }
}

export async function store(req, res, next) {
  try {
    const { judul, status } = req.body;
    if (kosong(judul)) {
      return res.status(400).json({ data: null, pesan: 'Judul kuis wajib diisi' });
    }
    if (String(judul).trim().length > 150) {
      return res.status(400).json({ data: null, pesan: 'Judul kuis maksimal 150 karakter' });
    }
    if (status !== undefined && !STATUS_VALID.includes(status)) {
      return res.status(400).json({ data: null, pesan: "Status kuis hanya boleh 'draf' atau 'siap'" });
    }

    const created = await Kuis.buatKuis({
      ...req.body,
      judul: String(judul).trim(),
      guru_id: guruIdBuat(req),
    });
    res.status(201).json({ data: created, pesan: 'Kuis berhasil dibuat' });
  } catch (err) {
    next(err);
  }
}

export async function update(req, res, next) {
  try {
    const kuis = await Kuis.ambilKuisById(req.params.id);
    if (!kuis || kuis.guru_id !== guruIdFilter(req)) {
      return res.status(404).json({ data: null, pesan: 'Kuis tidak ditemukan' });
    }

    const { judul, status } = req.body;
    if (judul !== undefined && (kosong(judul) || String(judul).trim().length > 150)) {
      return res.status(400).json({ data: null, pesan: 'Judul kuis wajib diisi (maksimal 150 karakter)' });
    }
    if (status !== undefined && !STATUS_VALID.includes(status)) {
      return res.status(400).json({ data: null, pesan: "Status kuis hanya boleh 'draf' atau 'siap'" });
    }

    const updated = await Kuis.ubahKuis(req.params.id, {
      ...req.body,
      judul: judul !== undefined ? String(judul).trim() : undefined,
    });
    res.json({ data: updated, pesan: 'Kuis berhasil diperbarui' });
  } catch (err) {
    next(err);
  }
}

export async function destroy(req, res, next) {
  try {
    const kuis = await Kuis.ambilKuisById(req.params.id);
    if (!kuis || kuis.guru_id !== guruIdFilter(req)) {
      return res.status(404).json({ data: null, pesan: 'Kuis tidak ditemukan' });
    }

    await Kuis.hapusKuis(req.params.id);
    res.json({ data: { id: Number(req.params.id) }, pesan: 'Kuis berhasil dihapus' });
  } catch (err) {
    next(err);
  }
}

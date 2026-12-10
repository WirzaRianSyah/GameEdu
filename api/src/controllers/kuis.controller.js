import * as Kuis from '../models/kuis.model.js';

export async function index(req, res, next) {
  try {
    const data = await Kuis.ambilSemuaKuis(req.query.guru_id);
    res.json({ data, pesan: 'Daftar kuis berhasil diambil' });
  } catch (err) {
    next(err);
  }
}

export async function show(req, res, next) {
  try {
    const kuis = await Kuis.ambilKuisById(req.params.id);
    if (!kuis) {
      return res.status(404).json({ data: null, pesan: 'Kuis tidak ditemukan' });
    }
    res.json({ data: kuis, pesan: 'Detail kuis berhasil diambil' });
  } catch (err) {
    next(err);
  }
}

export async function store(req, res, next) {
  try {
    const { judul } = req.body;
    if (!judul || !judul.trim()) {
      return res.status(400).json({ data: null, pesan: 'Judul kuis wajib diisi' });
    }
    const created = await Kuis.buatKuis(req.body);
    res.status(201).json({ data: created, pesan: 'Kuis berhasil dibuat' });
  } catch (err) {
    next(err);
  }
}

export async function update(req, res, next) {
  try {
    const updated = await Kuis.ubahKuis(req.params.id, req.body);
    if (!updated) {
      return res.status(404).json({ data: null, pesan: 'Kuis tidak ditemukan' });
    }
    res.json({ data: updated, pesan: 'Kuis berhasil diperbarui' });
  } catch (err) {
    next(err);
  }
}

export async function destroy(req, res, next) {
  try {
    const deleted = await Kuis.hapusKuis(req.params.id);
    if (!deleted) {
      return res.status(404).json({ data: null, pesan: 'Kuis tidak ditemukan' });
    }
    res.json({ data: { id: Number(req.params.id) }, pesan: 'Kuis berhasil dihapus' });
  } catch (err) {
    next(err);
  }
}
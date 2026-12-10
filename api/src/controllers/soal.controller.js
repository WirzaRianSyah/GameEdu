import * as Soal from '../models/soal.model.js';

const TIPE_VALID = ['pg', 'bs', 'isian'];

export async function index(req, res, next) {
  try {
    const { kuis_id } = req.query;
    const daftarSoal = await Soal.ambilSemuaSoal(kuis_id);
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
      return res.status(404).json({
        data: null,
        pesan: 'Soal tidak ditemukan',
      });
    }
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
    const { kuis_id, teks, tipe = 'pg', opsi } = req.body;

    if (!kuis_id || !teks || !teks.trim()) {
      return res.status(400).json({
        data: null,
        pesan: 'kuis_id dan teks soal wajib diisi',
      });
    }

    if (!TIPE_VALID.includes(tipe)) {
      return res.status(400).json({
        data: null,
        pesan: "Tipe soal harus salah satu dari: 'pg', 'bs', 'isian'",
      });
    }

    if (tipe === 'pg') {
      const jumlahKunci = Array.isArray(opsi)
        ? opsi.filter((o) => Boolean(o.is_kunci ?? o.kunci)).length
        : 0;
      if (jumlahKunci !== 1) {
        return res.status(400).json({
          data: null,
          pesan: 'Harus ada tepat satu kunci jawaban',
        });
      }
    }

    const soal = await Soal.simpanSoal(req.body);
    res.status(201).json({ data: soal, pesan: 'Soal tersimpan' });
  } catch (err) {
    next(err);
  }
}

export async function update(req, res, next) {
  try {
    const { tipe, opsi } = req.body;

    if (tipe !== undefined && !TIPE_VALID.includes(tipe)) {
      return res.status(400).json({
        data: null,
        pesan: "Tipe soal harus salah satu dari: 'pg', 'bs', 'isian'",
      });
    }

    if (tipe === 'pg' && opsi !== undefined) {
      const jumlahKunci = Array.isArray(opsi)
        ? opsi.filter((o) => Boolean(o.is_kunci ?? o.kunci)).length
        : 0;
      if (jumlahKunci !== 1) {
        return res.status(400).json({
          data: null,
          pesan: 'Harus ada tepat satu kunci jawaban',
        });
      }
    }

    const updated = await Soal.ubahSoal(req.params.id, req.body);
    if (!updated) {
      return res.status(404).json({ data: null, pesan: 'Soal tidak ditemukan' });
    }
    res.json({ data: updated, pesan: 'Soal berhasil diperbarui' });
  } catch (err) {
    next(err);
  }
}

export async function destroy(req, res, next) {
  try {
    const deleted = await Soal.hapusSoal(req.params.id);
    if (!deleted) {
      return res.status(404).json({ data: null, pesan: 'Soal tidak ditemukan' });
    }
    res.json({ data: { id: Number(req.params.id) }, pesan: 'Soal berhasil dihapus' });
  } catch (err) {
    next(err);
  }
}
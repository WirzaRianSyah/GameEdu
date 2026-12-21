import * as Sesi from '../models/sesi.model.js';
import * as Kelas from '../models/kelas.model.js';
import pool from '../config/db.js';
import { buatError, guruIdFilter, guruIdBuat, kosong } from '../utils/http.js';

// Perubahan status yang diizinkan
const ALUR_STATUS = {
  draf: ['terjadwal', 'berlangsung'],
  terjadwal: ['draf', 'berlangsung'],
  berlangsung: ['selesai'],
  selesai: [],
};

// Terima "2026-12-11T08:00", "2026-12-11 08:00" atau "...:00" -> "2026-12-11 08:00:00"
function normalJadwal(nilai) {
  if (nilai === null || nilai === '') return null;
  const cocok = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})(:\d{2})?$/.exec(String(nilai).trim());
  if (!cocok || Number.isNaN(Date.parse(`${cocok[1]}T${cocok[2]}`))) return undefined;
  return `${cocok[1]} ${cocok[2]}${cocok[3] || ':00'}`;
}

async function cariSesiMilik(req, id) {
  const sesi = await Sesi.ambilSesiById(id);
  const guruId = guruIdFilter(req);
  if (!sesi || (guruId && sesi.guru_id !== guruId)) throw buatError(404, 'Sesi tidak ditemukan');
  return sesi;
}

// Kuis harus ada, milik guru yang sama, berstatus "siap", dan punya minimal 1 soal
async function cekKuis(kuisId, guruId) {
  const [[kuis]] = await pool.query(
    `SELECT k.*, (SELECT COUNT(*) FROM soal s WHERE s.kuis_id = k.id) AS jumlah_soal
     FROM kuis k WHERE k.id = ?`,
    [kuisId]
  );
  if (!kuis || kuis.guru_id !== guruId) throw buatError(404, 'Kuis tidak ditemukan');
  if (kuis.status !== 'siap') throw buatError(400, 'Kuis masih draf. Ubah status kuis menjadi "siap" dulu');
  if (Number(kuis.jumlah_soal) === 0) throw buatError(400, 'Kuis belum punya soal');
}

async function cekKelas(kelasId, guruId) {
  const kelas = await Kelas.ambilKelasById(kelasId);
  if (!kelas || kelas.guru_id !== guruId) throw buatError(404, 'Kelas tidak ditemukan');
}

// GET /api/sesi?status=terjadwal&kelas_id=1
export async function index(req, res, next) {
  try {
    const { status, kelas_id } = req.query;
    if (status && !Sesi.STATUS_VALID.includes(status)) {
      return res.status(400).json({ data: null, pesan: `Status harus salah satu dari: ${Sesi.STATUS_VALID.join(', ')}` });
    }
    const data = await Sesi.ambilSemuaSesi({
      guruId: guruIdFilter(req),
      status: status || null,
      kelasId: kelas_id ? Number(kelas_id) : null,
    });
    res.json({ data, pesan: 'Daftar sesi berhasil diambil' });
  } catch (err) {
    next(err);
  }
}

// GET /api/sesi/kode/:kode  — detail sesi lengkap berdasarkan kode_room milik guru yang login
export async function showByKode(req, res, next) {
  try {
    const kode = String(req.params.kode || '').trim();
    const sesi = await Sesi.ambilSesiByKode(kode);
    const guruId = guruIdFilter(req);
    if (!sesi || (guruId && sesi.guru_id !== guruId)) {
      return res.status(404).json({ data: null, pesan: 'Sesi tidak ditemukan' });
    }
    const data = await Sesi.ambilSesiLengkap(sesi.id);
    res.json({ data, pesan: 'Detail sesi berhasil diambil' });
  } catch (err) {
    next(err);
  }
}

// GET /api/sesi/:id  — termasuk peserta dan papan sawah
export async function show(req, res, next) {
  try {
    await cariSesiMilik(req, req.params.id);
    const data = await Sesi.ambilSesiLengkap(req.params.id);
    res.json({ data, pesan: 'Detail sesi berhasil diambil' });
  } catch (err) {
    next(err);
  }
}

// POST /api/sesi  — kode_room dibuat otomatis; template rebut_sawah otomatis dibuatkan papan 5x5
export async function store(req, res, next) {
  try {
    const b = req.body;
    const guruId = guruIdBuat(req);

    if (kosong(b.nama)) return res.status(400).json({ data: null, pesan: 'Nama sesi wajib diisi' });
    if (b.nama.trim().length > 100) return res.status(400).json({ data: null, pesan: 'Nama sesi maksimal 100 karakter' });
    if (!b.kuis_id || !b.kelas_id) return res.status(400).json({ data: null, pesan: 'kuis_id dan kelas_id wajib diisi' });

    const template = b.template || 'speed_clash';
    const mode = b.mode || 'arena';
    if (!Sesi.TEMPLATE_VALID.includes(template)) {
      return res.status(400).json({ data: null, pesan: "Template harus 'speed_clash' atau 'rebut_sawah'" });
    }
    if (!Sesi.MODE_VALID.includes(mode)) {
      return res.status(400).json({ data: null, pesan: "Mode harus 'latihan' atau 'arena'" });
    }

    const jadwal = b.jadwal === undefined ? null : normalJadwal(b.jadwal);
    if (jadwal === undefined) {
      return res.status(400).json({ data: null, pesan: 'Format jadwal harus seperti 2026-12-11 08:00' });
    }

    const status = b.status || (jadwal ? 'terjadwal' : 'draf');
    if (!['draf', 'terjadwal'].includes(status)) {
      return res.status(400).json({ data: null, pesan: "Sesi baru hanya boleh berstatus 'draf' atau 'terjadwal'" });
    }
    if (status === 'terjadwal' && !jadwal) {
      return res.status(400).json({ data: null, pesan: 'Sesi terjadwal wajib punya jadwal' });
    }

    await cekKuis(b.kuis_id, guruId);
    await cekKelas(b.kelas_id, guruId);

    const data = await Sesi.buatSesi({
      guru_id: guruId, kuis_id: b.kuis_id, kelas_id: b.kelas_id, nama: b.nama.trim(),
      template, mode, status, jadwal,
    });
    res.status(201).json({ data, pesan: `Sesi berhasil dibuat dengan kode room ${data.kode_room}` });
  } catch (err) {
    next(err);
  }
}

// PUT /api/sesi/:id  — boleh sebagian kolom, contoh { "status": "berlangsung" }
export async function update(req, res, next) {
  try {
    const sesi = await cariSesiMilik(req, req.params.id);
    const b = req.body;
    const kolom = {};

    if (sesi.status === 'selesai') {
      return res.status(409).json({ data: null, pesan: 'Sesi yang sudah selesai tidak bisa diubah' });
    }

    // Kuis, kelas, template, mode hanya bisa diganti sebelum sesi dimulai
    const kolomSebelumMulai = ['kuis_id', 'kelas_id', 'template', 'mode'].filter((k) => b[k] !== undefined);
    if (kolomSebelumMulai.length && sesi.status === 'berlangsung') {
      return res.status(409).json({ data: null, pesan: `${kolomSebelumMulai.join(', ')} tidak bisa diubah saat sesi berlangsung` });
    }

    if (b.nama !== undefined) {
      if (kosong(b.nama) || b.nama.trim().length > 100) {
        return res.status(400).json({ data: null, pesan: 'Nama sesi wajib diisi (maksimal 100 karakter)' });
      }
      kolom.nama = b.nama.trim();
    }
    if (b.template !== undefined) {
      if (!Sesi.TEMPLATE_VALID.includes(b.template)) {
        return res.status(400).json({ data: null, pesan: "Template harus 'speed_clash' atau 'rebut_sawah'" });
      }
      kolom.template = b.template;
    }
    if (b.mode !== undefined) {
      if (!Sesi.MODE_VALID.includes(b.mode)) {
        return res.status(400).json({ data: null, pesan: "Mode harus 'latihan' atau 'arena'" });
      }
      kolom.mode = b.mode;
    }
    if (b.kuis_id !== undefined) {
      await cekKuis(b.kuis_id, sesi.guru_id);
      kolom.kuis_id = b.kuis_id;
    }
    if (b.kelas_id !== undefined) {
      await cekKelas(b.kelas_id, sesi.guru_id);
      kolom.kelas_id = b.kelas_id;
    }
    if (b.jadwal !== undefined) {
      const jadwal = normalJadwal(b.jadwal);
      if (jadwal === undefined) {
        return res.status(400).json({ data: null, pesan: 'Format jadwal harus seperti 2026-12-11 08:00' });
      }
      kolom.jadwal = jadwal;
    }

    if (b.status !== undefined && b.status !== sesi.status) {
      if (!Sesi.STATUS_VALID.includes(b.status)) {
        return res.status(400).json({ data: null, pesan: `Status harus salah satu dari: ${Sesi.STATUS_VALID.join(', ')}` });
      }
      if (!ALUR_STATUS[sesi.status].includes(b.status)) {
        return res.status(409).json({ data: null, pesan: `Status tidak bisa diubah dari '${sesi.status}' ke '${b.status}'` });
      }
      const jadwalAkhir = kolom.jadwal !== undefined ? kolom.jadwal : sesi.jadwal;
      if (b.status === 'terjadwal' && !jadwalAkhir) {
        return res.status(400).json({ data: null, pesan: 'Isi jadwal dulu sebelum menjadwalkan sesi' });
      }
      kolom.status = b.status; // mulai_at / selesai_at diisi NOW() di model
    }

    const data = await Sesi.ubahSesi(req.params.id, kolom, { templateLama: sesi.template });
    res.json({ data, pesan: 'Sesi berhasil diperbarui' });
  } catch (err) {
    next(err);
  }
}

// PUT /api/sesi/:id/petak/:petakId  — mengubah pemilik petak sawah saat sesi rebut_sawah berlangsung
export async function updatePetak(req, res, next) {
  try {
    const sesi = await cariSesiMilik(req, req.params.id);

    if (sesi.template !== 'rebut_sawah') {
      return res.status(400).json({ data: null, pesan: 'Petak sawah hanya tersedia untuk template rebut_sawah' });
    }
    if (sesi.status !== 'berlangsung') {
      return res.status(409).json({ data: null, pesan: 'Petak sawah hanya bisa diubah saat sesi berlangsung' });
    }

    const { tim_pemilik } = req.body;
    if (tim_pemilik === undefined) {
      return res.status(400).json({ data: null, pesan: 'tim_pemilik wajib diisi (A, B, C, D, atau null)' });
    }

    let timBersih = null;
    if (tim_pemilik !== null) {
      timBersih = String(tim_pemilik).trim().toUpperCase();
      if (!Sesi.TIM_VALID.includes(timBersih)) {
        return res.status(400).json({ data: null, pesan: 'tim_pemilik harus A, B, C, D, atau null' });
      }
    }

    const petak = await Sesi.ubahPemilikPetak(sesi.id, req.params.petakId, timBersih);
    if (!petak) {
      return res.status(404).json({ data: null, pesan: 'Petak sawah tidak ditemukan' });
    }
    res.json({ data: petak, pesan: 'Petak sawah berhasil diperbarui' });
  } catch (err) {
    next(err);
  }
}

// POST /api/sesi/:id/hasil  — dikirim smartboard saat permainan selesai
export async function simpanHasil(req, res, next) {
  try {
    const sesi = await cariSesiMilik(req, req.params.id);

    if (!['berlangsung', 'selesai'].includes(sesi.status)) {
      return res.status(409).json({ data: null, pesan: 'Hasil hanya bisa dikirim untuk sesi yang sedang berlangsung atau sudah selesai' });
    }

    const { peserta = [], jawaban = [] } = req.body || {};
    if (!Array.isArray(peserta) || !Array.isArray(jawaban)) {
      return res.status(400).json({ data: null, pesan: 'peserta dan jawaban harus berupa array' });
    }

    const data = await Sesi.simpanHasilSesi(sesi, { peserta, jawaban });
    res.json({ data, pesan: 'Hasil sesi berhasil disimpan' });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/sesi/:id  — peserta, papan sawah, dan jawaban sesi ikut terhapus
export async function destroy(req, res, next) {
  try {
    const sesi = await cariSesiMilik(req, req.params.id);
    if (sesi.status === 'berlangsung') {
      return res.status(409).json({ data: null, pesan: 'Sesi sedang berlangsung, selesaikan dulu sebelum dihapus' });
    }
    await Sesi.hapusSesi(req.params.id);
    res.json({ data: { id: Number(req.params.id) }, pesan: 'Sesi berhasil dihapus' });
  } catch (err) {
    next(err);
  }
}

import * as Siswa from '../models/siswa.model.js';
import { cariKelasMilik } from './kelas.controller.js';
import { buatError, kosong } from '../utils/http.js';

function validasiSiswa(body, wajibSemua) {
  const { nama, nis, tim_default } = body;
  if (wajibSemua || nama !== undefined) {
    if (kosong(nama) || nama.trim().length < 3) return 'Nama siswa minimal 3 karakter';
    if (nama.trim().length > 100) return 'Nama siswa maksimal 100 karakter';
  }
  if (wajibSemua || nis !== undefined) {
    if (!/^\d{5,20}$/.test(String(nis ?? '').trim())) return 'NIS harus berupa angka 5–20 digit';
  }
  if (tim_default !== undefined && tim_default !== null && !Siswa.TIM_VALID.includes(String(tim_default).toUpperCase())) {
    return 'Tim harus A, B, C, atau D';
  }
  return null;
}

// Ubah error NIS dobel dari MySQL menjadi pesan yang jelas
function tanganiNisDobel(err) {
  if (err.code === 'ER_DUP_ENTRY') return buatError(409, 'NIS sudah dipakai siswa lain di kelas ini');
  return err;
}

// Pastikan siswa ada dan kelasnya milik guru yang login
async function cariSiswaMilik(req, id) {
  const siswa = await Siswa.ambilSiswaById(id);
  if (!siswa) throw buatError(404, 'Siswa tidak ditemukan');
  try {
    await cariKelasMilik(req, siswa.kelas_id);
  } catch {
    throw buatError(404, 'Siswa tidak ditemukan');
  }
  return siswa;
}

// POST /api/kelas/:id/siswa  — tim otomatis ke tim yang anggotanya paling sedikit kalau tidak diisi
export async function store(req, res, next) {
  try {
    const kelas = await cariKelasMilik(req, req.params.id);
    const salah = validasiSiswa(req.body, true);
    if (salah) return res.status(400).json({ data: null, pesan: salah });

    const tim = req.body.tim_default
      ? String(req.body.tim_default).toUpperCase()
      : await Siswa.timPalingSedikit(kelas.id);

    const data = await Siswa.buatSiswa({ ...req.body, kelas_id: kelas.id, tim_default: tim }).catch((err) => {
      throw tanganiNisDobel(err);
    });
    res.status(201).json({ data, pesan: 'Siswa berhasil ditambahkan' });
  } catch (err) {
    next(err);
  }
}

// GET /api/siswa/:id
export async function show(req, res, next) {
  try {
    const data = await cariSiswaMilik(req, req.params.id);
    res.json({ data, pesan: 'Detail siswa berhasil diambil' });
  } catch (err) {
    next(err);
  }
}

// PUT /api/siswa/:id  — boleh mengirim sebagian kolom; kelas_id untuk memindah siswa ke kelas lain
export async function update(req, res, next) {
  try {
    await cariSiswaMilik(req, req.params.id);
    const salah = validasiSiswa(req.body, false);
    if (salah) return res.status(400).json({ data: null, pesan: salah });

    if (req.body.kelas_id !== undefined) await cariKelasMilik(req, req.body.kelas_id);

    const data = await Siswa.ubahSiswa(req.params.id, {
      ...req.body,
      tim_default: req.body.tim_default ? String(req.body.tim_default).toUpperCase() : undefined,
    }).catch((err) => {
      throw tanganiNisDobel(err);
    });
    res.json({ data, pesan: 'Data siswa berhasil diperbarui' });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/siswa/:id
export async function destroy(req, res, next) {
  try {
    await cariSiswaMilik(req, req.params.id);
    await Siswa.hapusSiswa(req.params.id);
    res.json({ data: { id: Number(req.params.id) }, pesan: 'Siswa berhasil dihapus' });
  } catch (err) {
    next(err);
  }
}

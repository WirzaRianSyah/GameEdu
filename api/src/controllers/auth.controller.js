import jwt from 'jsonwebtoken';
import * as Smartboard from '../models/smartboard.model.js';
import { guruIdBuat, kosong } from '../utils/http.js';

// Format kode pairing yang tampil di layar smartboard, contoh K7Q-29D
const FORMAT_KODE = /^[A-Z0-9]{3}-[A-Z0-9]{3}$/;

// POST /api/auth/pairing  (dipanggil web GURU)
// Guru mengetik kode yang tampil di layar smartboard → smartboard terhubung ke akun guru itu
export async function pairing(req, res, next) {
  try {
    const kode = String(req.body.kode_pairing || '').trim().toUpperCase();
    if (!FORMAT_KODE.test(kode)) {
      return res.status(400).json({ data: null, pesan: 'Kode pairing harus seperti K7Q-29D' });
    }
    const nama = kosong(req.body.nama) ? 'Smartboard' : String(req.body.nama).trim();
    if (nama.length > 80) {
      return res.status(400).json({ data: null, pesan: 'Nama smartboard maksimal 80 karakter' });
    }

    const data = await Smartboard.hubungkan({ guru_id: guruIdBuat(req), nama, kode_pairing: kode });
    res.status(201).json({ data, pesan: `Smartboard "${data.nama}" berhasil terhubung` });
  } catch (err) {
    next(err);
  }
}

// GET /api/auth/pairing/:kode  (dipanggil SMARTBOARD, tanpa login)
// Smartboard menanyakan berkala: "kode saya sudah dihubungkan guru belum?"
// Kalau sudah, smartboard mendapat token untuk memanggil API berikutnya.
export async function statusPairing(req, res, next) {
  try {
    const kode = String(req.params.kode || '').trim().toUpperCase();
    if (!FORMAT_KODE.test(kode)) {
      return res.status(400).json({ data: null, pesan: 'Kode pairing harus seperti K7Q-29D' });
    }
    const sb = await Smartboard.ambilByKode(kode);
    if (!sb) {
      return res.status(404).json({ data: null, pesan: 'Kode belum dihubungkan oleh guru' });
    }
    await Smartboard.tandaiAktif(sb.id);

    const token = jwt.sign(
      { smartboard_id: sb.id, guru_id: sb.guru_id, peran: 'smartboard' },
      process.env.JWT_SECRET,
      { expiresIn: '12h' }
    );
    res.json({
      data: {
        token,
        smartboard: { id: sb.id, nama: sb.nama, kode_pairing: sb.kode_pairing },
        guru: { id: sb.guru_id, nama: sb.guru_nama },
      },
      pesan: 'Smartboard terhubung',
    });
  } catch (err) {
    next(err);
  }
}

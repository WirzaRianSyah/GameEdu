// Fungsi bantu yang dipakai banyak controller.

// Membuat error dengan kode HTTP. Dilempar di controller/model,
// lalu ditangkap middleware/errorHandler.js (memakai err.statusCode).
export function buatError(statusCode, pesan) {
  const err = new Error(pesan);
  err.statusCode = statusCode;
  return err;
}

// ID guru yang sedang login.
// Selama middleware authGuru belum ada, ID diambil dari body / query (?guru_id=1).
// Setelah authGuru dipasang, req.guru.id otomatis dipakai.
export function guruIdFilter(req) {
  const id = req.guru?.id ?? req.body?.guru_id ?? req.query?.guru_id;
  return id ? Number(id) : null;
}

// Sama seperti di atas, tapi untuk membuat data baru: default guru 1 (sama seperti kuis.model.js)
export function guruIdBuat(req) {
  return guruIdFilter(req) ?? 1;
}

// Teks kosong / hanya spasi dianggap tidak diisi
export const kosong = (v) => v === undefined || v === null || String(v).trim() === '';

// Huruf + angka tanpa yang mirip (0/O, 1/I) supaya kode mudah dibaca di papan
const KARAKTER = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function kodeAcak(panjang) {
  let hasil = '';
  for (let i = 0; i < panjang; i++) hasil += KARAKTER[Math.floor(Math.random() * KARAKTER.length)];
  return hasil;
}

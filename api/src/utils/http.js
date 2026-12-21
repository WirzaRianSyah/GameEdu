// Fungsi bantu yang dipakai banyak controller.

// Membuat error dengan kode HTTP. Dilempar di controller/model,
// lalu ditangkap middleware/errorHandler.js (memakai err.statusCode).
export function buatError(statusCode, pesan) {
  const err = new Error(pesan);
  err.statusCode = statusCode;
  return err;
}

// ID guru yang sedang login dari middleware authGuru (req.guru.id).
export function guruIdFilter(req) {
  return req.guru?.id ? Number(req.guru.id) : null;
}

// Sama seperti di atas, untuk membuat data baru wajib ada req.guru.id
export function guruIdBuat(req) {
  if (!req.guru?.id) {
    throw buatError(401, 'Silakan login dulu');
  }
  return Number(req.guru.id);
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

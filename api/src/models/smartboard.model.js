import pool from '../config/db.js';

export async function ambilByKode(kode) {
  const [rows] = await pool.query(
    `SELECT sb.*, g.nama AS guru_nama
     FROM smartboard sb JOIN guru g ON g.id = sb.guru_id
     WHERE sb.kode_pairing = ?
     ORDER BY sb.terakhir_aktif DESC
     LIMIT 1`,
    [kode]
  );
  return rows[0] || null;
}

// Kode yang sama dipakai lagi → perbarui baris lama (pindah guru / ganti nama), selain itu buat baru
export async function hubungkan({ guru_id, nama, kode_pairing }) {
  const lama = await ambilByKode(kode_pairing);
  if (lama) {
    await pool.query(
      'UPDATE smartboard SET guru_id = ?, nama = ?, terakhir_aktif = NOW() WHERE id = ?',
      [guru_id, nama, lama.id]
    );
  } else {
    await pool.query(
      'INSERT INTO smartboard (guru_id, nama, kode_pairing, terakhir_aktif) VALUES (?, ?, ?, NOW())',
      [guru_id, nama, kode_pairing]
    );
  }
  return ambilByKode(kode_pairing);
}

export async function tandaiAktif(id) {
  await pool.query('UPDATE smartboard SET terakhir_aktif = NOW() WHERE id = ?', [id]);
}

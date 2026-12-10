import pool from '../config/db.js';

export const TIM_VALID = ['A', 'B', 'C', 'D'];

export async function ambilSiswaKelas(kelasId, { q, tim } = {}) {
  const [rows] = await pool.query(
    `SELECT * FROM siswa
     WHERE kelas_id = ?
       AND (? IS NULL OR nama LIKE ? OR nis LIKE ?)
       AND (? IS NULL OR tim_default = ?)
     ORDER BY nama ASC`,
    [kelasId, q || null, `%${q || ''}%`, `%${q || ''}%`, tim || null, tim || null]
  );
  return rows;
}

export async function ambilSiswaById(id) {
  const [rows] = await pool.query(
    `SELECT s.*, k.nama AS kelas_nama
     FROM siswa s JOIN kelas k ON k.id = s.kelas_id
     WHERE s.id = ?`,
    [id]
  );
  return rows[0] || null;
}

// Tim dengan anggota paling sedikit di kelas itu, supaya pembagian tim seimbang
export async function timPalingSedikit(kelasId) {
  const [rows] = await pool.query(
    'SELECT tim_default, COUNT(*) AS jumlah FROM siswa WHERE kelas_id = ? GROUP BY tim_default',
    [kelasId]
  );
  const jumlah = Object.fromEntries(TIM_VALID.map((t) => [t, 0]));
  rows.forEach((r) => { jumlah[r.tim_default] = Number(r.jumlah); });
  return TIM_VALID.reduce((terkecil, t) => (jumlah[t] < jumlah[terkecil] ? t : terkecil), 'A');
}

export async function buatSiswa({ kelas_id, nama, nis, tim_default }) {
  const [result] = await pool.query(
    'INSERT INTO siswa (kelas_id, nama, nis, tim_default) VALUES (?, ?, ?, ?)',
    [kelas_id, nama.trim(), String(nis).trim(), tim_default]
  );
  return ambilSiswaById(result.insertId);
}

export async function ubahSiswa(id, { kelas_id, nama, nis, tim_default }) {
  await pool.query(
    `UPDATE siswa
     SET kelas_id = COALESCE(?, kelas_id),
         nama = COALESCE(?, nama),
         nis = COALESCE(?, nis),
         tim_default = COALESCE(?, tim_default)
     WHERE id = ?`,
    [kelas_id ?? null, nama?.trim() ?? null, nis != null ? String(nis).trim() : null, tim_default ?? null, id]
  );
  return ambilSiswaById(id);
}

export async function hapusSiswa(id) {
  const [result] = await pool.query('DELETE FROM siswa WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

import pool from '../config/db.js';

// Kolom profil guru yang aman dikirim ke frontend (tanpa password_hash)
const KOLOM_AMAN = 'id, nama, email, mapel, sekolah, created_at';

export async function ambilGuruById(id) {
  const [rows] = await pool.query(`SELECT ${KOLOM_AMAN} FROM guru WHERE id = ?`, [id]);
  return rows[0] || null;
}

// Dipakai internal saat verifikasi login; jangan kirim hasilnya langsung ke response
export async function ambilByEmailUntukLogin(email) {
  const [rows] = await pool.query(
    'SELECT id, nama, email, password_hash, mapel, sekolah, created_at FROM guru WHERE LOWER(email) = LOWER(?) LIMIT 1',
    [email]
  );
  return rows[0] || null;
}

export async function ambilPasswordHash(id) {
  const [rows] = await pool.query('SELECT password_hash FROM guru WHERE id = ?', [id]);
  return rows[0]?.password_hash || null;
}

export async function cekEmailDipakaiLain(email, kecualikanId) {
  const [rows] = await pool.query(
    'SELECT id FROM guru WHERE LOWER(email) = LOWER(?) AND id != ? LIMIT 1',
    [email, kecualikanId]
  );
  return rows.length > 0;
}

export async function ubahProfil(id, { nama, mapel, sekolah, email }) {
  await pool.query(
    `UPDATE guru
     SET nama = COALESCE(?, nama),
         mapel = COALESCE(?, mapel),
         sekolah = COALESCE(?, sekolah),
         email = COALESCE(?, email)
     WHERE id = ?`,
    [nama ?? null, mapel ?? null, sekolah ?? null, email ?? null, id]
  );
  return ambilGuruById(id);
}

export async function ubahPassword(id, passwordHash) {
  const [result] = await pool.query('UPDATE guru SET password_hash = ? WHERE id = ?', [passwordHash, id]);
  return result.affectedRows > 0;
}

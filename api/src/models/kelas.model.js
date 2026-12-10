import pool from '../config/db.js';
import { kodeAcak } from '../utils/http.js';

const SELECT_KELAS = `
  SELECT k.*,
         (SELECT COUNT(*) FROM siswa s WHERE s.kelas_id = k.id) AS jumlah_siswa,
         (SELECT COUNT(*) FROM sesi  x WHERE x.kelas_id = k.id) AS jumlah_sesi
  FROM kelas k`;

export async function ambilSemuaKelas(guruId) {
  const [rows] = await pool.query(
    `${SELECT_KELAS}
     WHERE (? IS NULL OR k.guru_id = ?)
     ORDER BY k.nama ASC`,
    [guruId, guruId]
  );
  return rows;
}

export async function ambilKelasById(id) {
  const [rows] = await pool.query(`${SELECT_KELAS} WHERE k.id = ?`, [id]);
  return rows[0] || null;
}

// Kode gabung format KLS-XXX (sama seperti seed), dicoba ulang kalau kebetulan sudah dipakai
export async function buatKelas({ guru_id, nama, tahun_ajaran }) {
  for (let percobaan = 0; percobaan < 5; percobaan++) {
    const kode = `KLS-${kodeAcak(3)}`;
    try {
      const [result] = await pool.query(
        'INSERT INTO kelas (guru_id, nama, tahun_ajaran, kode_gabung) VALUES (?, ?, ?, ?)',
        [guru_id, nama.trim(), tahun_ajaran.trim(), kode]
      );
      return ambilKelasById(result.insertId);
    } catch (err) {
      if (err.code !== 'ER_DUP_ENTRY') throw err;
    }
  }
  throw new Error('Gagal membuat kode gabung yang unik, coba lagi');
}

export async function ubahKelas(id, { nama, tahun_ajaran }) {
  await pool.query(
    `UPDATE kelas
     SET nama = COALESCE(?, nama),
         tahun_ajaran = COALESCE(?, tahun_ajaran)
     WHERE id = ?`,
    [nama?.trim() ?? null, tahun_ajaran?.trim() ?? null, id]
  );
  return ambilKelasById(id);
}

export async function hapusKelas(id) {
  const [result] = await pool.query('DELETE FROM kelas WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

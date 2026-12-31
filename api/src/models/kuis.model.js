import pool from '../config/db.js';

export async function ambilSemuaKuis(guruId) {
  const [rows] = await pool.query(
    `SELECT k.*, COUNT(s.id) AS jumlah_soal
     FROM kuis k
     LEFT JOIN soal s ON s.kuis_id = k.id
     WHERE (? IS NULL OR k.guru_id = ?)
     GROUP BY k.id
     ORDER BY k.id DESC`,
    [guruId || null, guruId || null]
  );
  return rows;
}

export async function ambilKuisById(id) {
  const [kuisRows] = await pool.query('SELECT * FROM kuis WHERE id = ?', [id]);
  if (kuisRows.length === 0) return null;

  const [soalRows] = await pool.query(
    'SELECT * FROM soal WHERE kuis_id = ? ORDER BY id ASC',
    [id]
  );

  const soalIds = soalRows.map((s) => s.id);
  let opsiRows = [];
  if (soalIds.length > 0) {
    const placeholders = soalIds.map(() => '?').join(',');
    const [rows] = await pool.query(
      `SELECT * FROM opsi WHERE soal_id IN (${placeholders}) ORDER BY huruf ASC`,
      soalIds
    );
    opsiRows = rows;
  }

  const soalLengkap = soalRows.map((s) => ({
    ...s,
    opsi: opsiRows.filter((o) => o.soal_id === s.id),
  }));

  return {
    ...kuisRows[0],
    soal: soalLengkap,
  };
}

export async function buatKuis(data) {
  const { guru_id, judul, mapel, bab, kelas_sasaran, status } = data;
  const [result] = await pool.query(
    `INSERT INTO kuis (guru_id, judul, mapel, bab, kelas_sasaran, status)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      guru_id,
      judul,
      mapel || 'Matematika',
      bab || judul,
      kelas_sasaran || 'XI',
      status || 'draf',
    ]
  );
  return ambilKuisById(result.insertId);
}

export async function ubahKuis(id, data) {
  const { judul, mapel, bab, kelas_sasaran, status } = data;
  await pool.query(
    `UPDATE kuis
     SET judul = COALESCE(?, judul),
         mapel = COALESCE(?, mapel),
         bab = COALESCE(?, bab),
         kelas_sasaran = COALESCE(?, kelas_sasaran),
         status = COALESCE(?, status)
     WHERE id = ?`,
    [judul ?? null, mapel ?? null, bab ?? null, kelas_sasaran ?? null, status ?? null, id]
  );
  return ambilKuisById(id);
}

export async function hapusKuis(id) {
  const [result] = await pool.query('DELETE FROM kuis WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

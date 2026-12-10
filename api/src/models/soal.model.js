import pool from '../config/db.js';

const TIPE_VALID = ['pg', 'bs', 'isian'];

async function lampirkanOpsi(daftarSoal) {
  if (!Array.isArray(daftarSoal) || daftarSoal.length === 0) return [];

  const ids = daftarSoal.map((s) => s.id);
  const [semuaOpsi] = await pool.query(
    'SELECT * FROM opsi WHERE soal_id IN (?) ORDER BY huruf ASC',
    [ids]
  );

  const petaOpsi = new Map();
  for (const item of semuaOpsi) {
    if (!petaOpsi.has(item.soal_id)) {
      petaOpsi.set(item.soal_id, []);
    }
    petaOpsi.get(item.soal_id).push(item);
  }

  return daftarSoal.map((soal) => ({
    ...soal,
    opsi: petaOpsi.get(soal.id) || [],
  }));
}

export async function ambilSemuaSoal(kuisId = null) {
  let rows;
  if (kuisId !== null && kuisId !== undefined && kuisId !== '') {
    const [filtered] = await pool.query(
      'SELECT * FROM soal WHERE kuis_id = ? ORDER BY id ASC',
      [Number(kuisId)]
    );
    rows = filtered;
  } else {
    const [all] = await pool.query('SELECT * FROM soal ORDER BY id ASC');
    rows = all;
  }

  return lampirkanOpsi(rows);
}

export async function ambilSoalById(id) {
  const [rows] = await pool.query('SELECT * FROM soal WHERE id = ?', [id]);
  if (rows.length === 0) return null;
  const [opsi] = await pool.query(
    'SELECT * FROM opsi WHERE soal_id = ? ORDER BY huruf ASC',
    [id]
  );
  return { ...rows[0], opsi };
}

export async function simpanSoal(data) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const {
      kuis_id,
      tipe = 'pg',
      teks,
      bloom = 'C2',
      kesulitan = 'sedang',
      durasi_detik = 30,
      pembahasan = null,
      opsi = [],
    } = data;

    const tipeNormal = TIPE_VALID.includes(tipe) ? tipe : 'pg';

    const [soalRes] = await conn.query(
      `INSERT INTO soal (kuis_id, tipe, teks, bloom, kesulitan, durasi_detik, pembahasan)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [kuis_id, tipeNormal, teks, bloom, kesulitan, durasi_detik, pembahasan]
    );

    const soalId = soalRes.insertId;

    if (tipeNormal === 'pg' && Array.isArray(opsi) && opsi.length > 0) {
      for (const item of opsi) {
        await conn.query(
          'INSERT INTO opsi (soal_id, huruf, teks, is_kunci) VALUES (?, ?, ?, ?)',
          [soalId, item.huruf, item.teks, Boolean(item.is_kunci ?? item.kunci)]
        );
      }
    }

    await conn.commit();
    return ambilSoalById(soalId);
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function ubahSoal(id, data) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [existing] = await conn.query('SELECT * FROM soal WHERE id = ?', [id]);
    if (existing.length === 0) {
      await conn.rollback();
      return null;
    }

    const {
      kuis_id,
      tipe,
      teks,
      bloom,
      kesulitan,
      durasi_detik,
      pembahasan,
      opsi,
    } = data;

    const tipeBerikutnya = tipe ?? existing[0].tipe;

    await conn.query(
      `UPDATE soal
       SET kuis_id = COALESCE(?, kuis_id),
           tipe = COALESCE(?, tipe),
           teks = COALESCE(?, teks),
           bloom = COALESCE(?, bloom),
           kesulitan = COALESCE(?, kesulitan),
           durasi_detik = COALESCE(?, durasi_detik),
           pembahasan = COALESCE(?, pembahasan)
       WHERE id = ?`,
      [kuis_id, tipe, teks, bloom, kesulitan, durasi_detik, pembahasan, id]
    );

    if (Array.isArray(opsi)) {
      await conn.query('DELETE FROM opsi WHERE soal_id = ?', [id]);
      if (tipeBerikutnya === 'pg' && opsi.length > 0) {
        for (const item of opsi) {
          await conn.query(
            'INSERT INTO opsi (soal_id, huruf, teks, is_kunci) VALUES (?, ?, ?, ?)',
            [id, item.huruf, item.teks, Boolean(item.is_kunci ?? item.kunci)]
          );
        }
      }
    }

    await conn.commit();
    return ambilSoalById(id);
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function hapusSoal(id) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query('DELETE FROM opsi WHERE soal_id = ?', [id]);
    const [result] = await conn.query('DELETE FROM soal WHERE id = ?', [id]);
    await conn.commit();
    return result.affectedRows > 0;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
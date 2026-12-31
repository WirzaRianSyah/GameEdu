import pool from '../config/db.js';

const TIPE_VALID = ['pg', 'bs', 'isian'];
const HURUF_URUT = ['A', 'B', 'C', 'D'];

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

// Normalisasi opsi sesuai tipe soal:
// - pg: opsi A-D sesuai input
// - bs: selalu disimpan sebagai A "Benar" dan B "Salah"
// - isian: jawaban benar disimpan sebagai opsi A dengan is_kunci true
function susunBarisOpsi(soalId, tipe, opsi = []) {
  const daftar = Array.isArray(opsi) ? opsi : [];
  if (daftar.length === 0) return [];

  if (tipe === 'bs') {
    const kunciItem = daftar.find((o) => Boolean(o.is_kunci ?? o.kunci));
    const hurufKunci = String(kunciItem?.huruf || '').toUpperCase();
    const teksKunci = String(kunciItem?.teks || '').trim().toLowerCase();
    const benarAdalahKunci = hurufKunci ? hurufKunci === 'A' : teksKunci !== 'salah';
    return [
      [soalId, 'A', 'Benar', benarAdalahKunci],
      [soalId, 'B', 'Salah', !benarAdalahKunci],
    ];
  }

  if (tipe === 'isian') {
    const kunciItem = daftar.find((o) => Boolean(o.is_kunci ?? o.kunci)) || daftar[0];
    return [[soalId, 'A', String(kunciItem.teks ?? '').trim(), true]];
  }

  return daftar.map((item, idx) => [
    soalId,
    String(item.huruf || HURUF_URUT[idx] || 'A').toUpperCase(),
    String(item.teks ?? '').trim(),
    Boolean(item.is_kunci ?? item.kunci),
  ]);
}

export async function ambilSemuaSoal(kuisId = null, guruId = null) {
  let rows;
  if (kuisId !== null && kuisId !== undefined && kuisId !== '') {
    const [filtered] = await pool.query(
      `SELECT s.* FROM soal s
       JOIN kuis k ON k.id = s.kuis_id
       WHERE s.kuis_id = ? AND (? IS NULL OR k.guru_id = ?)
       ORDER BY s.id ASC`,
      [Number(kuisId), guruId, guruId]
    );
    rows = filtered;
  } else {
    const [all] = await pool.query(
      `SELECT s.* FROM soal s
       JOIN kuis k ON k.id = s.kuis_id
       WHERE (? IS NULL OR k.guru_id = ?)
       ORDER BY s.id ASC`,
      [guruId, guruId]
    );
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
    const barisOpsi = susunBarisOpsi(soalId, tipeNormal, opsi);
    if (barisOpsi.length > 0) {
      await conn.query('INSERT INTO opsi (soal_id, huruf, teks, is_kunci) VALUES ?', [barisOpsi]);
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
      [
        kuis_id ?? null,
        tipe ?? null,
        teks ?? null,
        bloom ?? null,
        kesulitan ?? null,
        durasi_detik ?? null,
        pembahasan ?? null,
        id,
      ]
    );

    if (Array.isArray(opsi)) {
      await conn.query('DELETE FROM opsi WHERE soal_id = ?', [id]);
      const barisOpsi = susunBarisOpsi(id, tipeBerikutnya, opsi);
      if (barisOpsi.length > 0) {
        await conn.query('INSERT INTO opsi (soal_id, huruf, teks, is_kunci) VALUES ?', [barisOpsi]);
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

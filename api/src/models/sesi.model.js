import pool from '../config/db.js';

export const TEMPLATE_VALID = ['speed_clash', 'rebut_sawah'];
export const MODE_VALID = ['latihan', 'arena'];
export const STATUS_VALID = ['draf', 'terjadwal', 'berlangsung', 'selesai'];
export const TIM_VALID = ['A', 'B', 'C', 'D'];
export const YAKIN_VALID = ['ragu', 'cukup', 'yakin'];

const SELECT_SESI = `
  SELECT x.*,
         k.judul AS kuis_judul,
         kl.nama AS kelas_nama,
         (SELECT COUNT(*) FROM soal s WHERE s.kuis_id = x.kuis_id)        AS jumlah_soal,
         (SELECT COUNT(*) FROM peserta_sesi p WHERE p.sesi_id = x.id)     AS jumlah_peserta
  FROM sesi x
  JOIN kuis k   ON k.id = x.kuis_id
  JOIN kelas kl ON kl.id = x.kelas_id`;

// Rumus poin per jawaban di server agar tidak bisa dimanipulasi klien
export function hitungPoin({ template, benar, waktuMs, durasiDetik }) {
  if (!benar) return 0;
  if (template === 'rebut_sawah') return 100;
  const maksMs = Math.max(1, Number(durasiDetik || 30) * 1000);
  const rasio = Math.max(0, 1 - Number(waktuMs || 0) / maksMs);
  return 500 + Math.round(500 * rasio);
}

// Urutan daftar: yang berlangsung paling atas, lalu terjadwal, draf, selesai
export async function ambilSemuaSesi({ guruId, status, kelasId }) {
  const [rows] = await pool.query(
    `${SELECT_SESI}
     WHERE (? IS NULL OR x.guru_id = ?)
       AND (? IS NULL OR x.status = ?)
       AND (? IS NULL OR x.kelas_id = ?)
     ORDER BY FIELD(x.status, 'berlangsung', 'terjadwal', 'draf', 'selesai'), x.jadwal IS NULL, x.jadwal ASC, x.id DESC`,
    [guruId, guruId, status, status, kelasId, kelasId]
  );
  return rows;
}

export async function ambilSesiById(id) {
  const [rows] = await pool.query(`${SELECT_SESI} WHERE x.id = ?`, [id]);
  return rows[0] || null;
}

export async function ambilSesiByKode(kodeRoom) {
  const [rows] = await pool.query(`${SELECT_SESI} WHERE x.kode_room = ?`, [kodeRoom]);
  return rows[0] || null;
}

// Detail lengkap: + daftar peserta dan papan sawah (khusus template rebut_sawah)
export async function ambilSesiLengkap(id) {
  const sesi = await ambilSesiById(id);
  if (!sesi) return null;

  const [peserta] = await pool.query(
    `SELECT p.*, s.nama, s.nis
     FROM peserta_sesi p JOIN siswa s ON s.id = p.siswa_id
     WHERE p.sesi_id = ?
     ORDER BY p.poin DESC, s.nama ASC`,
    [id]
  );
  const [petak] = await pool.query(
    'SELECT * FROM petak_sawah WHERE sesi_id = ? ORDER BY baris ASC, kolom ASC',
    [id]
  );
  return { ...sesi, peserta, petak_sawah: petak };
}

// Nilai petak papan 5x5: tengah 500, cincin dalam 300, pinggir 100/200 berselang-seling
function nilaiPetak(baris, kolom) {
  const jarak = Math.max(Math.abs(baris - 3), Math.abs(kolom - 3));
  if (jarak === 0) return 500;
  if (jarak === 1) return 300;
  return (baris + kolom) % 2 === 0 ? 200 : 100;
}

async function buatPapanSawah(koneksi, sesiId) {
  const baris = [];
  for (let b = 1; b <= 5; b++) {
    for (let k = 1; k <= 5; k++) baris.push([sesiId, b, k, nilaiPetak(b, k)]);
  }
  await koneksi.query('INSERT INTO petak_sawah (sesi_id, baris, kolom, nilai) VALUES ?', [baris]);
}

// Kode room 6 angka (contoh 482913), angka pertama bukan 0
const kodeRoomAcak = () => String(Math.floor(100000 + Math.random() * 900000));

export async function buatSesi(data) {
  const koneksi = await pool.getConnection();
  try {
    await koneksi.beginTransaction();

    let sesiId = null;
    for (let percobaan = 0; percobaan < 5 && !sesiId; percobaan++) {
      try {
        const [result] = await koneksi.query(
          `INSERT INTO sesi (guru_id, kuis_id, kelas_id, nama, template, mode, kode_room, status, jadwal)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [data.guru_id, data.kuis_id, data.kelas_id, data.nama, data.template, data.mode,
            kodeRoomAcak(), data.status, data.jadwal]
        );
        sesiId = result.insertId;
      } catch (err) {
        if (err.code !== 'ER_DUP_ENTRY') throw err; // kode room kebetulan sudah dipakai -> coba lagi
      }
    }
    if (!sesiId) throw new Error('Gagal membuat kode room yang unik, coba lagi');

    if (data.template === 'rebut_sawah') await buatPapanSawah(koneksi, sesiId);

    await koneksi.commit();
    return ambilSesiLengkap(sesiId);
  } catch (err) {
    await koneksi.rollback();
    throw err;
  } finally {
    koneksi.release();
  }
}

// kolom: objek { nama_kolom: nilai } yang sudah divalidasi controller
export async function ubahSesi(id, kolom, { templateLama } = {}) {
  const koneksi = await pool.getConnection();
  try {
    await koneksi.beginTransaction();

    if (Object.keys(kolom).length > 0) {
      await koneksi.query('UPDATE sesi SET ? WHERE id = ?', [kolom, id]);
    }

    // Catat waktu mulai / selesai memakai jam database
    if (kolom.status === 'berlangsung') {
      await koneksi.query('UPDATE sesi SET mulai_at = NOW() WHERE id = ?', [id]);
    }
    if (kolom.status === 'selesai') {
      await koneksi.query('UPDATE sesi SET selesai_at = NOW() WHERE id = ?', [id]);
    }

    // Ganti template: buat / hapus papan sawah
    if (kolom.template && kolom.template !== templateLama) {
      await koneksi.query('DELETE FROM petak_sawah WHERE sesi_id = ?', [id]);
      if (kolom.template === 'rebut_sawah') await buatPapanSawah(koneksi, id);
    }

    await koneksi.commit();
    return ambilSesiLengkap(id);
  } catch (err) {
    await koneksi.rollback();
    throw err;
  } finally {
    koneksi.release();
  }
}

export async function ubahPemilikPetak(sesiId, petakId, timPemilik) {
  const [result] = await pool.query(
    'UPDATE petak_sawah SET tim_pemilik = ? WHERE id = ? AND sesi_id = ?',
    [timPemilik, petakId, sesiId]
  );
  if (result.affectedRows === 0) return null;

  const [rows] = await pool.query('SELECT * FROM petak_sawah WHERE id = ? AND sesi_id = ?', [petakId, sesiId]);
  return rows[0] || null;
}

// Simpan hasil sesi dari smartboard dalam satu transaksi; benar-salah & poin dihitung di server
export async function simpanHasilSesi(sesi, { peserta = [], jawaban = [] }) {
  const koneksi = await pool.getConnection();
  try {
    await koneksi.beginTransaction();

    const [daftarSiswa] = await koneksi.query(
      'SELECT id, tim_default FROM siswa WHERE kelas_id = ?',
      [sesi.kelas_id]
    );
    const siswaMap = new Map(daftarSiswa.map((s) => [Number(s.id), s]));

    const [daftarSoal] = await koneksi.query(
      'SELECT id, tipe, durasi_detik FROM soal WHERE kuis_id = ?',
      [sesi.kuis_id]
    );
    const soalMap = new Map(daftarSoal.map((s) => [Number(s.id), s]));

    const opsiMap = new Map();
    const kunciIsianMap = new Map();
    if (daftarSoal.length > 0) {
      const soalIds = daftarSoal.map((s) => s.id);
      const [daftarOpsi] = await koneksi.query(
        'SELECT id, soal_id, teks, is_kunci FROM opsi WHERE soal_id IN (?)',
        [soalIds]
      );
      for (const o of daftarOpsi) {
        opsiMap.set(Number(o.id), o);
        if (o.is_kunci) {
          kunciIsianMap.set(Number(o.soal_id), String(o.teks || '').trim().toLowerCase());
        }
      }
    }

    const poinPerSiswa = new Map();
    const barisJawaban = [];

    for (const j of jawaban) {
      const siswaId = Number(j?.siswa_id);
      const soalId = Number(j?.soal_id);
      if (!siswaMap.has(siswaId) || !soalMap.has(soalId)) continue;

      const soal = soalMap.get(soalId);
      const maksMs = Math.max(0, Number(soal.durasi_detik || 30) * 1000);
      const waktuMs = Math.min(maksMs, Math.max(0, Math.round(Number(j?.waktu_ms) || 0)));
      const yakin = YAKIN_VALID.includes(j?.yakin) ? j.yakin : 'cukup';

      let opsiId = null;
      let isian = null;
      let benar = false;

      if (j?.opsi_id !== undefined && j?.opsi_id !== null && j?.opsi_id !== '') {
        const opsi = opsiMap.get(Number(j.opsi_id));
        if (opsi && Number(opsi.soal_id) === soalId) {
          opsiId = Number(opsi.id);
          benar = Boolean(opsi.is_kunci);
        }
      } else if (soal.tipe === 'isian') {
        const teksIsian = j?.isian !== undefined && j?.isian !== null ? String(j.isian).trim() : '';
        isian = teksIsian ? teksIsian.slice(0, 255) : null;
        const kunciTeks = kunciIsianMap.get(soalId);
        benar = Boolean(teksIsian && kunciTeks && teksIsian.toLowerCase() === kunciTeks);
      }

      const poin = hitungPoin({
        template: sesi.template,
        benar,
        waktuMs,
        durasiDetik: soal.durasi_detik,
      });
      poinPerSiswa.set(siswaId, (poinPerSiswa.get(siswaId) || 0) + poin);

      barisJawaban.push([siswaId, soalId, opsiId, sesi.id, null, isian, benar, waktuMs, yakin]);
    }

    const pesertaUnik = new Map();
    for (const p of peserta) {
      const siswaId = Number(p?.siswa_id);
      if (!siswaMap.has(siswaId)) continue;

      const timInput = p?.tim ? String(p.tim).trim().toUpperCase() : '';
      const tim = TIM_VALID.includes(timInput) ? timInput : siswaMap.get(siswaId).tim_default;
      const tereliminasi = Boolean(p?.tereliminasi);
      const poin = poinPerSiswa.get(siswaId) || 0;

      pesertaUnik.set(siswaId, [sesi.id, siswaId, tim, poin, tereliminasi]);
    }
    const barisPeserta = Array.from(pesertaUnik.values());

    // Hapus hasil lama agar sesi dapat dimainkan ulang tanpa bentrok
    await koneksi.query('DELETE FROM jawaban WHERE sesi_id = ?', [sesi.id]);
    await koneksi.query('DELETE FROM peserta_sesi WHERE sesi_id = ?', [sesi.id]);

    if (barisPeserta.length > 0) {
      await koneksi.query(
        'INSERT INTO peserta_sesi (sesi_id, siswa_id, tim, poin, tereliminasi) VALUES ?',
        [barisPeserta]
      );
    }

    if (barisJawaban.length > 0) {
      await koneksi.query(
        'INSERT INTO jawaban (siswa_id, soal_id, opsi_id, sesi_id, latihan_id, isian, benar, waktu_ms, yakin) VALUES ?',
        [barisJawaban]
      );
    }

    await koneksi.commit();
    return { peserta: barisPeserta.length, jawaban: barisJawaban.length };
  } catch (err) {
    await koneksi.rollback();
    throw err;
  } finally {
    koneksi.release();
  }
}

export async function hapusSesi(id) {
  const [result] = await pool.query('DELETE FROM sesi WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

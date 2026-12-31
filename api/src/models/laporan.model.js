import pool from '../config/db.js';
import * as Kelas from './kelas.model.js';
import * as Sesi from './sesi.model.js';

export async function laporanKelas(kelasId) {
  const kelas = await Kelas.ambilKelasById(kelasId);
  if (!kelas) return null;

  const [[ringkasanSesi]] = await pool.query(
    "SELECT COUNT(*) AS sesi_selesai FROM sesi WHERE kelas_id = ? AND status = 'selesai'",
    [kelasId]
  );

  const [[ringkasanJawaban]] = await pool.query(
    `SELECT COUNT(j.id) AS jumlah_jawaban,
            ROUND(AVG(j.benar) * 100) AS akurasi
     FROM jawaban j
     JOIN siswa sw ON sw.id = j.siswa_id
     WHERE sw.kelas_id = ?`,
    [kelasId]
  );

  // Akurasi per level Bloom (JOIN jawaban-soal-siswa, GROUP BY bloom)
  const [bloom] = await pool.query(
    `SELECT so.bloom,
            ROUND(AVG(j.benar) * 100) AS persen_benar,
            COUNT(j.id) AS jumlah_jawaban
     FROM jawaban j
     JOIN soal so ON so.id = j.soal_id
     JOIN siswa sw ON sw.id = j.siswa_id
     WHERE sw.kelas_id = ?
     GROUP BY so.bloom
     ORDER BY so.bloom ASC`,
    [kelasId]
  );

  const [sesi] = await pool.query(
    `SELECT x.id, x.nama, x.template, x.mode, x.kode_room, x.status, x.jadwal, x.mulai_at, x.selesai_at,
            k.judul AS kuis_judul,
            (SELECT COUNT(*) FROM peserta_sesi p WHERE p.sesi_id = x.id) AS peserta,
            (SELECT ROUND(AVG(j.benar) * 100) FROM jawaban j WHERE j.sesi_id = x.id) AS akurasi
     FROM sesi x
     JOIN kuis k ON k.id = x.kuis_id
     WHERE x.kelas_id = ? AND x.status = 'selesai'
     ORDER BY x.selesai_at DESC, x.id DESC`,
    [kelasId]
  );

  // Agregasi jawaban dan peserta_sesi dipisah dalam subquery agar poin tidak terlipat ganda
  const [siswa] = await pool.query(
    `SELECT sw.id, sw.nama, sw.nis, sw.tim_default AS tim,
            COALESCE(jw.jumlah_jawaban, 0) AS jumlah_jawaban,
            COALESCE(jw.benar, 0) AS benar,
            jw.akurasi,
            COALESCE(ps.poin, 0) AS poin
     FROM siswa sw
     LEFT JOIN (
       SELECT j.siswa_id,
              COUNT(j.id) AS jumlah_jawaban,
              SUM(j.benar) AS benar,
              ROUND(AVG(j.benar) * 100) AS akurasi
       FROM jawaban j
       GROUP BY j.siswa_id
     ) jw ON jw.siswa_id = sw.id
     LEFT JOIN (
       SELECT p.siswa_id,
              SUM(p.poin) AS poin
       FROM peserta_sesi p
       GROUP BY p.siswa_id
     ) ps ON ps.siswa_id = sw.id
     WHERE sw.kelas_id = ?
     ORDER BY COALESCE(ps.poin, 0) DESC, sw.nama ASC`,
    [kelasId]
  );

  // Jangan gunakan alias kolom agregat di ORDER BY agar kompatibel dengan MySQL & MariaDB
  const [soalSulit] = await pool.query(
    `SELECT so.id AS soal_id,
            so.teks,
            so.bloom,
            so.tipe,
            ROUND(AVG(j.benar) * 100) AS akurasi,
            COUNT(j.id) AS jumlah_jawaban,
            SUM(CASE WHEN j.yakin = 'yakin' AND j.benar = 0 THEN 1 ELSE 0 END) AS yakin_tapi_salah
     FROM jawaban j
     JOIN soal so ON so.id = j.soal_id
     JOIN siswa sw ON sw.id = j.siswa_id
     WHERE sw.kelas_id = ?
     GROUP BY so.id, so.teks, so.bloom, so.tipe
     ORDER BY AVG(j.benar) IS NULL, AVG(j.benar) ASC, SUM(CASE WHEN j.yakin = 'yakin' AND j.benar = 0 THEN 1 ELSE 0 END) DESC, so.id ASC
     LIMIT 5`,
    [kelasId]
  );

  return {
    kelas,
    ringkasan: {
      jumlah_siswa: kelas.jumlah_siswa,
      sesi_selesai: ringkasanSesi.sesi_selesai,
      jumlah_jawaban: ringkasanJawaban.jumlah_jawaban,
      akurasi: ringkasanJawaban.akurasi,
    },
    bloom,
    sesi,
    siswa,
    soal_sulit: soalSulit,
  };
}

export async function laporanSesi(sesiId) {
  const sesi = await Sesi.ambilSesiById(sesiId);
  if (!sesi) return null;

  const jumlahSoal = Number(sesi.jumlah_soal) || 0;

  const [peserta] = await pool.query(
    `SELECT p.siswa_id, sw.nama, sw.nis, p.tim, p.poin, p.tereliminasi,
            COALESCE(jw.dijawab, 0) AS dijawab,
            COALESCE(jw.benar, 0) AS benar,
            CASE WHEN ? > 0 THEN ROUND(COALESCE(jw.benar, 0) / ? * 100) ELSE 0 END AS nilai,
            jw.waktu_rata_ms
     FROM peserta_sesi p
     JOIN siswa sw ON sw.id = p.siswa_id
     LEFT JOIN (
       SELECT j.siswa_id,
              COUNT(j.id) AS dijawab,
              SUM(j.benar) AS benar,
              ROUND(AVG(j.waktu_ms)) AS waktu_rata_ms
       FROM jawaban j
       WHERE j.sesi_id = ?
       GROUP BY j.siswa_id
     ) jw ON jw.siswa_id = p.siswa_id
     WHERE p.sesi_id = ?
     ORDER BY p.poin DESC, sw.nama ASC`,
    [jumlahSoal, jumlahSoal, sesiId, sesiId]
  );

  const [soalRows] = await pool.query(
    `SELECT so.id AS soal_id,
            so.teks,
            so.bloom,
            ROUND(AVG(j.benar) * 100) AS persen_benar,
            COUNT(j.id) AS jumlah_jawaban
     FROM soal so
     LEFT JOIN jawaban j ON j.soal_id = so.id AND j.sesi_id = ?
     WHERE so.kuis_id = ?
     GROUP BY so.id, so.teks, so.bloom
     ORDER BY so.id ASC`,
    [sesiId, sesi.kuis_id]
  );
  const perSoal = soalRows.map((row, idx) => ({ nomor: idx + 1, ...row }));

  const [tim] = await pool.query(
    `SELECT p.tim,
            COALESCE(SUM(p.poin), 0) AS poin,
            COUNT(p.id) AS anggota
     FROM peserta_sesi p
     WHERE p.sesi_id = ?
     GROUP BY p.tim
     ORDER BY SUM(p.poin) DESC, p.tim ASC`,
    [sesiId]
  );

  const [petak] = await pool.query(
    `SELECT ps.tim_pemilik AS tim,
            COUNT(ps.id) AS jumlah_petak,
            COALESCE(SUM(ps.nilai), 0) AS nilai
     FROM petak_sawah ps
     WHERE ps.sesi_id = ? AND ps.tim_pemilik IS NOT NULL
     GROUP BY ps.tim_pemilik
     ORDER BY SUM(ps.nilai) DESC, ps.tim_pemilik ASC`,
    [sesiId]
  );

  return {
    sesi,
    jumlah_soal: jumlahSoal,
    peserta,
    per_soal: perSoal,
    tim,
    petak,
  };
}

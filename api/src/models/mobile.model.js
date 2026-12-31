import pool from '../config/db.js';

export const TIM_RESMI = {
  A: { nama: 'Komering', warna: { bg: '#A5B4FC', fg: '#1E1B4B' } },
  B: { nama: 'Ogan', warna: { bg: '#FDBA74', fg: '#431407' } },
  C: { nama: 'Lematang', warna: { bg: '#5EEAD4', fg: '#042F2E' } },
  D: { nama: 'Musi', warna: { bg: '#F9A8D4', fg: '#500724' } },
};

export async function masukSiswa(kodeKelas, nis) {
  const [kelasRows] = await pool.query(
    'SELECT id, guru_id, nama, kode_gabung FROM kelas WHERE LOWER(kode_gabung) = LOWER(?) LIMIT 1',
    [kodeKelas]
  );
  const kelas = kelasRows[0];
  if (!kelas) return null;

  const [siswaRows] = await pool.query(
    'SELECT id, kelas_id, nama, nis, tim_default FROM siswa WHERE kelas_id = ? AND nis = ? LIMIT 1',
    [kelas.id, nis]
  );
  const siswa = siswaRows[0];
  if (!siswa) return null;

  await pool.query('UPDATE siswa SET login_terakhir = NOW() WHERE id = ?', [siswa.id]);

  return { kelas, siswa };
}

export async function ambilBerandaSiswa(siswaId, kelasId) {
  const [sesiBerlangsung] = await pool.query(
    `SELECT id, nama, template, kode_room
     FROM sesi
     WHERE kelas_id = ? AND status = 'berlangsung'
     ORDER BY mulai_at DESC, id DESC`,
    [kelasId]
  );

  const [[xpRow]] = await pool.query(
    `SELECT
       COALESCE((SELECT SUM(poin) FROM peserta_sesi WHERE siswa_id = ?), 0)
       + COALESCE((SELECT SUM(skor) FROM latihan WHERE siswa_id = ?), 0) AS xp,
       (SELECT ROUND(AVG(benar) * 100) FROM jawaban WHERE siswa_id = ?) AS akurasi,
       (SELECT COUNT(*) FROM peserta_sesi WHERE siswa_id = ?) AS jumlah_sesi,
       (SELECT COUNT(*) FROM latihan WHERE siswa_id = ? AND selesai_at IS NOT NULL) AS jumlah_latihan`,
    [siswaId, siswaId, siswaId, siswaId, siswaId]
  );

  const [latihanTerakhir] = await pool.query(
    `SELECT l.id, l.kuis_id, k.judul, l.skor, l.mulai_at, l.selesai_at
     FROM latihan l
     JOIN kuis k ON k.id = l.kuis_id
     WHERE l.siswa_id = ?
     ORDER BY l.mulai_at DESC, l.id DESC
     LIMIT 3`,
    [siswaId]
  );

  const xp = Number(xpRow?.xp || 0);
  return {
    sesi_berlangsung: sesiBerlangsung,
    statistik: {
      xp,
      level: Math.floor(xp / 500) + 1,
      akurasi: xpRow?.akurasi ?? null,
      jumlah_sesi: Number(xpRow?.jumlah_sesi || 0),
      jumlah_latihan: Number(xpRow?.jumlah_latihan || 0),
    },
    latihan_terakhir: latihanTerakhir,
  };
}

export async function gabungSesiSiswa(siswaId, kelasId, kodeRoom) {
  const [sesiRows] = await pool.query(
    `SELECT x.id, x.nama, x.template, x.mode, x.kode_room, x.status, x.kuis_id, x.kelas_id,
            k.judul AS kuis_judul, kl.nama AS kelas_nama,
            (SELECT COUNT(*) FROM soal s WHERE s.kuis_id = x.kuis_id) AS jumlah_soal
     FROM sesi x
     JOIN kuis k ON k.id = x.kuis_id
     JOIN kelas kl ON kl.id = x.kelas_id
     WHERE x.kode_room = ? AND x.kelas_id = ?
     LIMIT 1`,
    [kodeRoom, kelasId]
  );
  const sesi = sesiRows[0];
  if (!sesi) return { errorStatus: 404, errorPesan: 'Sesi tidak ditemukan di kelas kamu' };

  if (!['berlangsung', 'terjadwal'].includes(sesi.status)) {
    return { errorStatus: 409, errorPesan: 'Sesi sudah selesai atau masih draf' };
  }

  const [[siswa]] = await pool.query('SELECT tim_default FROM siswa WHERE id = ?', [siswaId]);
  const tim = siswa?.tim_default || 'A';

  // Simpan peserta_sesi tanpa membuat baris dobel
  await pool.query(
    `INSERT IGNORE INTO peserta_sesi (sesi_id, siswa_id, tim, poin, tereliminasi)
     VALUES (?, ?, ?, 0, FALSE)`,
    [sesi.id, siswaId, tim]
  );

  return { sesi: { ...sesi, tim } };
}

export async function ambilDaftarLatihan(siswaId, kelasId) {
  const [rows] = await pool.query(
    `SELECT k.id, k.judul, k.mapel, k.bab,
            (SELECT COUNT(*) FROM soal s WHERE s.kuis_id = k.id) AS jumlah_soal,
            (SELECT MAX(l.skor) FROM latihan l WHERE l.kuis_id = k.id AND l.siswa_id = ? AND l.selesai_at IS NOT NULL) AS skor_terbaik
     FROM kuis k
     JOIN kelas kl ON kl.guru_id = k.guru_id
     WHERE kl.id = ? AND k.status = 'siap'
     ORDER BY k.id ASC`,
    [siswaId, kelasId]
  );
  return rows;
}

export async function mulaiLatihan(siswaId, kelasId, kuisId) {
  const [[kuis]] = await pool.query(
    `SELECT k.id, k.judul, k.status
     FROM kuis k
     JOIN kelas kl ON kl.guru_id = k.guru_id
     WHERE k.id = ? AND kl.id = ?`,
    [kuisId, kelasId]
  );
  if (!kuis) return { errorStatus: 404, errorPesan: 'Kuis tidak ditemukan' };
  if (kuis.status !== 'siap') return { errorStatus: 400, errorPesan: 'Kuis belum siap untuk latihan' };

  const [soalRows] = await pool.query(
    'SELECT id, kuis_id, tipe, teks, bloom, kesulitan, durasi_detik FROM soal WHERE kuis_id = ? ORDER BY id ASC',
    [kuisId]
  );
  if (soalRows.length === 0) return { errorStatus: 400, errorPesan: 'Kuis belum memiliki soal' };

  const soalIds = soalRows.map((s) => s.id);
  // Sengaja TIDAK memilih kolom is_kunci agar kunci tidak bocor ke HP siswa
  const [opsiRows] = await pool.query(
    'SELECT id, soal_id, huruf, teks FROM opsi WHERE soal_id IN (?) ORDER BY huruf ASC',
    [soalIds]
  );

  const [insertRes] = await pool.query(
    'INSERT INTO latihan (siswa_id, kuis_id, skor, mulai_at) VALUES (?, ?, 0, NOW())',
    [siswaId, kuisId]
  );

  const soal = soalRows.map((s) => ({
    ...s,
    opsi: s.tipe === 'isian' ? [] : opsiRows.filter((o) => o.soal_id === s.id),
  }));

  return {
    data: {
      percobaan_id: insertRes.insertId,
      kuis_id: Number(kuisId),
      soal,
    },
  };
}

export async function jawabLatihan(siswaId, percobaanId, { soalId, opsiId, isian, yakin, waktuMs }) {
  const [[percobaan]] = await pool.query(
    'SELECT id, siswa_id, kuis_id, selesai_at FROM latihan WHERE id = ?',
    [percobaanId]
  );
  if (!percobaan || percobaan.siswa_id !== siswaId) {
    return { errorStatus: 404, errorPesan: 'Percobaan latihan tidak ditemukan' };
  }
  if (percobaan.selesai_at !== null) {
    return { errorStatus: 409, errorPesan: 'Latihan ini sudah selesai' };
  }

  const [[soal]] = await pool.query(
    'SELECT id, kuis_id, tipe, durasi_detik, pembahasan FROM soal WHERE id = ?',
    [soalId]
  );
  if (!soal || soal.kuis_id !== percobaan.kuis_id) {
    return { errorStatus: 404, errorPesan: 'Soal tidak ditemukan dalam kuis ini' };
  }

  const [[sudah]] = await pool.query(
    'SELECT id FROM jawaban WHERE latihan_id = ? AND soal_id = ? LIMIT 1',
    [percobaanId, soalId]
  );
  if (sudah) {
    return { errorStatus: 409, errorPesan: 'Soal ini sudah dijawab' };
  }

  const [opsiRows] = await pool.query(
    'SELECT id, huruf, teks, is_kunci FROM opsi WHERE soal_id = ? ORDER BY huruf ASC',
    [soalId]
  );
  const opsiKunci = opsiRows.find((o) => Boolean(o.is_kunci));

  let benar = false;
  let opsiIdSimpan = null;
  let isianSimpan = null;

  if (soal.tipe === 'isian') {
    const teksInput = isian !== undefined && isian !== null ? String(isian).trim() : '';
    isianSimpan = teksInput ? teksInput.slice(0, 255) : null;
    const teksKunci = String(opsiKunci?.teks || '').trim().toLowerCase();
    benar = Boolean(teksInput && teksKunci && teksInput.toLowerCase() === teksKunci);
  } else if (opsiId !== undefined && opsiId !== null && opsiId !== '') {
    const opsiDipilih = opsiRows.find((o) => Number(o.id) === Number(opsiId));
    if (opsiDipilih) {
      opsiIdSimpan = opsiDipilih.id;
      benar = Boolean(opsiDipilih.is_kunci);
    }
  }

  const maksMs = Math.max(0, Number(soal.durasi_detik || 30) * 1000);
  const waktuBersih = Math.min(maksMs, Math.max(0, Math.round(Number(waktuMs) || 0)));
  const yakinBersih = ['ragu', 'cukup', 'yakin'].includes(yakin) ? yakin : 'cukup';

  await pool.query(
    `INSERT INTO jawaban (siswa_id, soal_id, opsi_id, sesi_id, latihan_id, isian, benar, waktu_ms, yakin)
     VALUES (?, ?, ?, NULL, ?, ?, ?, ?, ?)`,
    [siswaId, soalId, opsiIdSimpan, percobaanId, isianSimpan, benar, waktuBersih, yakinBersih]
  );

  return {
    data: {
      benar,
      kunci: soal.tipe === 'isian' ? opsiKunci?.teks || '' : opsiKunci?.huruf || '',
      pembahasan: soal.pembahasan,
    },
  };
}

export async function hasilLatihan(siswaId, percobaanId) {
  const [[percobaan]] = await pool.query(
    'SELECT id, siswa_id, kuis_id, skor, mulai_at, selesai_at FROM latihan WHERE id = ?',
    [percobaanId]
  );
  if (!percobaan || percobaan.siswa_id !== siswaId) {
    return { errorStatus: 404, errorPesan: 'Percobaan latihan tidak ditemukan' };
  }

  const [soalRows] = await pool.query(
    'SELECT id, bloom FROM soal WHERE kuis_id = ? ORDER BY id ASC',
    [percobaan.kuis_id]
  );
  const [jawabanRows] = await pool.query(
    'SELECT soal_id, benar, yakin FROM jawaban WHERE latihan_id = ?',
    [percobaanId]
  );

  const jumlahSoal = soalRows.length;
  const jawabanMap = new Map(jawabanRows.map((j) => [Number(j.soal_id), j]));
  const jumlahBenar = jawabanRows.filter((j) => Boolean(j.benar)).length;
  const nilai = jumlahSoal > 0 ? Math.round((jumlahBenar / jumlahSoal) * 100) : 0;

  const nomorSalah = [];
  soalRows.forEach((s, idx) => {
    const j = jawabanMap.get(Number(s.id));
    if (!j || !j.benar) nomorSalah.push(idx + 1);
  });

  const yakinTapiSalah = jawabanRows.filter(
    (j) => j.yakin === 'yakin' && !j.benar
  ).length;

  const [bloom] = await pool.query(
    `SELECT so.bloom,
            ROUND(AVG(j.benar) * 100) AS persen_benar,
            COUNT(j.id) AS jumlah_jawaban
     FROM jawaban j
     JOIN soal so ON so.id = j.soal_id
     WHERE j.latihan_id = ?
     GROUP BY so.bloom
     ORDER BY so.bloom ASC`,
    [percobaanId]
  );

  if (percobaan.selesai_at === null) {
    await pool.query(
      'UPDATE latihan SET skor = ?, selesai_at = NOW() WHERE id = ?',
      [nilai, percobaanId]
    );
  }

  return {
    data: {
      percobaan_id: percobaan.id,
      kuis_id: percobaan.kuis_id,
      nilai,
      jumlah_benar: jumlahBenar,
      jumlah_soal: jumlahSoal,
      bloom,
      nomor_salah: nomorSalah,
      yakin_tapi_salah: yakinTapiSalah,
    },
  };
}

export async function ambilPeringkatKelas(siswaId, kelasId, periode = 'semua') {
  const filterMinggu = periode === 'minggu';

  const [siswaRows] = await pool.query(
    `SELECT sw.id AS siswa_id, sw.nama, sw.nis, sw.tim_default AS tim,
            COALESCE((
              SELECT SUM(ps.poin)
              FROM peserta_sesi ps
              JOIN sesi x ON x.id = ps.sesi_id
              WHERE ps.siswa_id = sw.id
                ${filterMinggu ? 'AND x.selesai_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)' : ''}
            ), 0)
            + COALESCE((
              SELECT SUM(l.skor)
              FROM latihan l
              WHERE l.siswa_id = sw.id AND l.selesai_at IS NOT NULL
                ${filterMinggu ? 'AND l.selesai_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)' : ''}
            ), 0) AS poin
     FROM siswa sw
     WHERE sw.kelas_id = ?
     ORDER BY poin DESC, sw.nama ASC`,
    [kelasId]
  );

  const siswa = siswaRows.map((row, idx) => ({
    peringkat: idx + 1,
    ...row,
    adalah_saya: Number(row.siswa_id) === Number(siswaId),
  }));

  const tim = ['A', 'B', 'C', 'D']
    .map((kode) => {
      const anggota = siswaRows.filter((s) => s.tim === kode);
      return {
        tim: kode,
        nama: TIM_RESMI[kode].nama,
        warna: TIM_RESMI[kode].warna,
        poin: anggota.reduce((acc, s) => acc + Number(s.poin || 0), 0),
        anggota: anggota.length,
      };
    })
    .sort((a, b) => b.poin - a.poin);

  return { periode: filterMinggu ? 'minggu' : 'semua', siswa, tim };
}

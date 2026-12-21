// Hook dan fungsi bantu simulasi jawaban siswa untuk Mode Demo smartboard.
// Terpisah di file ini agar nanti mudah diganti dengan event realtime Socket.io.
import { useCallback, useRef } from 'react';
import { KODE_TIM } from '../theme/tokens';

const LEVEL_YAKIN = ['ragu', 'cukup', 'yakin'];

// Generator bilangan pseudo-acak deterministik 0..1 dari seed integer
function pseudoAcak(seed) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

// Kemampuan dasar siswa tetap per siswa.id (0.50 .. 0.90)
export function kemampuanSiswa(siswaId) {
  return 0.5 + pseudoAcak(Number(siswaId || 1) * 19) * 0.4;
}

// Penalti peluang benar untuk soal sulit dan level Bloom tinggi
function pengaliSoal(soal) {
  const penaltiKesulitan =
    soal?.kesulitan === 'sulit' ? -0.18 : soal?.kesulitan === 'sedang' ? -0.06 : 0.06;
  const angkaBloom = Number(String(soal?.bloom || 'C2').replace(/\D/g, '')) || 2;
  const penaltiBloom = -Math.max(0, angkaBloom - 2) * 0.04;
  return penaltiKesulitan + penaltiBloom;
}

// Rumus poin Speed Clash sama persis dengan server (api/src/models/sesi.model.js)
export function hitungPoinSpeedClash({ benar, waktuMs, durasiDetik }) {
  if (!benar) return 0;
  const maksMs = Math.max(1, Number(durasiDetik || 30) * 1000);
  const rasio = Math.max(0, 1 - Number(waktuMs || 0) / maksMs);
  return 500 + Math.round(500 * rasio);
}

// Buat seluruh daftar simulasi jawaban sekali per soal untuk peserta aktif
export function buatSimulasiSoal(soal, pesertaAktif = []) {
  if (!soal || pesertaAktif.length === 0) return [];

  const opsi = soal.opsi || [];
  const opsiKunci = opsi.find((o) => Boolean(o.is_kunci)) || opsi[0];
  const opsiSalah = opsi.filter((o) => !o.is_kunci);
  const durasiMs = Math.max(3000, Number(soal.durasi_detik || 30) * 1000);

  return pesertaAktif.map((p, idx) => {
    const siswaId = p.siswa_id ?? p.id;
    const seed = siswaId * 131 + Number(soal.id || 1) * 37 + idx * 7;
    const peluang = Math.min(
      0.95,
      Math.max(0.18, kemampuanSiswa(siswaId) + pengaliSoal(soal))
    );
    const benar = pseudoAcak(seed) < peluang;

    // Waktu jawab acak (terikat durasi soal)
    const fraksiWaktu = 0.12 + pseudoAcak(seed + 11) * 0.72;
    const waktu_ms = Math.min(durasiMs - 500, Math.max(800, Math.round(durasiMs * fraksiWaktu)));

    let opsi_id = null;
    let isian = null;

    if (soal.tipe === 'isian') {
      const kunciTeks = String(opsiKunci?.teks || '0').trim();
      if (benar) {
        isian = kunciTeks;
      } else {
        const angka = Number(kunciTeks);
        isian = Number.isNaN(angka) ? `${kunciTeks}?` : String(angka + 2);
      }
    } else if (opsi.length > 0) {
      if (benar) {
        opsi_id = opsiKunci?.id ?? null;
      } else if (opsiSalah.length > 0) {
        const pilih = Math.floor(pseudoAcak(seed + 23) * opsiSalah.length);
        opsi_id = opsiSalah[pilih]?.id ?? null;
      } else {
        opsi_id = opsi[0]?.id ?? null;
      }
    }

    const yakinIdx = Math.floor(pseudoAcak(seed + 41) * LEVEL_YAKIN.length);
    const yakin = LEVEL_YAKIN[yakinIdx] || 'cukup';

    return {
      siswa_id: siswaId,
      soal_id: soal.id,
      opsi_id,
      isian,
      benar,
      waktu_ms,
      yakin,
    };
  });
}

// Buat hasil simulasi per tim untuk 1 giliran Rebut Sawah (dari simulasi siswa di tiap tim)
export function buatSimulasiTim(soal, siswaList = []) {
  const hasilSiswa = buatSimulasiSoal(soal, siswaList);
  const siswaMap = new Map(siswaList.map((s) => [Number(s.id), s]));

  const perTim = {};
  KODE_TIM.forEach((kode) => {
    perTim[kode] = { tim: kode, anggota: 0, benarCount: 0, waktuTercepatMs: Infinity };
  });

  hasilSiswa.forEach((j) => {
    const sw = siswaMap.get(Number(j.siswa_id));
    const kode = sw?.tim_default || 'A';
    if (!perTim[kode]) return;
    perTim[kode].anggota += 1;
    if (j.benar) {
      perTim[kode].benarCount += 1;
      perTim[kode].waktuTercepatMs = Math.min(perTim[kode].waktuTercepatMs, j.waktu_ms);
    }
  });

  const ringkasanTim = KODE_TIM.map((kode) => {
    const t = perTim[kode];
    const benar = t.anggota > 0 && t.benarCount >= Math.ceil(t.anggota / 2);
    const waktu_ms = Number.isFinite(t.waktuTercepatMs) ? t.waktuTercepatMs : 99999;
    return { tim: kode, anggota: t.anggota, benar, waktu_ms };
  });

  return { ringkasanTim, hasilSiswa };
}

// Hook cache simulasi per soalId agar tidak pernah berubah saat render ulang
export function useSimulasiJawaban() {
  const cacheRef = useRef(new Map());

  const ambilUntukSoal = useCallback((soal, pesertaAktif) => {
    if (!soal) return [];
    const kunci = `${soal.id}:${pesertaAktif.map((p) => p.siswa_id ?? p.id).join(',')}`;
    if (!cacheRef.current.has(kunci)) {
      cacheRef.current.set(kunci, buatSimulasiSoal(soal, pesertaAktif));
    }
    return cacheRef.current.get(kunci);
  }, []);

  const resetSimulasi = useCallback(() => {
    cacheRef.current.clear();
  }, []);

  return { ambilUntukSoal, resetSimulasi };
}

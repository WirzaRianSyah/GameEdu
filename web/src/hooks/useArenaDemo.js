// Mode demo smartboard (presentasi tanpa HP): jawaban siswa disimulasikan dengan useSimulasiJawaban.
// Bentuk kembaliannya sama dengan useArena (mode realtime) sehingga halaman memakai satu tampilan.
import { useCallback, useEffect, useRef, useState } from 'react';
import { simpanHasil, ubahPetak, ubahSesi } from '../services/api';
import { hitungPoinSpeedClash, useSimulasiJawaban } from './useSimulasiJawaban';
import { KODE_TIM } from '../theme/tokens';
import { STATE_AWAL } from './useArena';

function buatGame(sesi, siswa) {
  return {
    pemain: siswa.map((s) => ({
      siswa_id: s.id,
      nama: s.nama,
      tim: s.tim_default,
      poin: 0,
      tereliminasi: false,
      online: true,
      kapten: false,
    })),
    fase: 'lobi',
    idx: -1,
    mulaiAt: 0,
    revival: false,
    aktif: [],
    simulasi: [],
    riwayat: [],
    reveal: null,
    petak: (sesi?.petak_sawah || []).map((p) => ({ ...p })),
    timGiliran: null,
    dipilih: null,
    hasilAkhir: null,
    statusSesi: sesi?.status,
  };
}

export function useArenaDemo({ aktif = false, sesi = null, daftarSoal = [], siswa = [] }) {
  const { ambilUntukSoal, resetSimulasi } = useSimulasiJawaban();
  const g = useRef(buatGame(sesi, siswa));
  const [state, setState] = useState({ ...STATE_AWAL, koneksi: 'demo' });
  const sawahMode = sesi?.template === 'rebut_sawah';
  const eliminasi = sesi?.template === 'speed_clash' && sesi?.mode === 'arena';

  const skorTim = useCallback(
    (game) =>
      KODE_TIM.map((tim) => {
        if (sawahMode) {
          const milik = game.petak.filter((p) => p.tim_pemilik === tim);
          return { tim, poin: milik.reduce((n, p) => n + Number(p.nilai || 0), 0), jumlahPetak: milik.length };
        }
        return { tim, poin: game.pemain.filter((p) => p.tim === tim).reduce((n, p) => n + p.poin, 0) };
      }).sort((a, b) => b.poin - a.poin || (b.jumlahPetak || 0) - (a.jumlahPetak || 0)),
    [sawahMode]
  );

  // Salin isi game (ref) ke state yang dirender
  const tampilkan = useCallback(
    (tambahan = {}) => {
      const game = g.current;
      const soal = daftarSoal[game.idx];
      const urut = [...game.pemain].sort((a, b) => b.poin - a.poin);
      setState((prev) => ({
        ...prev,
        koneksi: 'demo',
        pesan: '',
        fase: game.fase,
        pemain: game.pemain,
        soal:
          soal && game.fase !== 'lobi'
            ? {
                soalId: soal.id,
                nomor: game.idx + 1,
                total: daftarSoal.length,
                teks: soal.teks,
                tipe: soal.tipe,
                opsi: soal.tipe === 'isian' ? [] : (soal.opsi || []).map(({ id, huruf, teks }) => ({ id, huruf, teks })),
                durasiDetik: Number(soal.durasi_detik || 30),
                bloom: soal.bloom,
                kesulitan: soal.kesulitan,
                revival: game.revival,
              }
            : null,
        reveal: game.reveal,
        leaderboard: { pemain: urut.slice(0, 10), tim: skorTim(game) },
        sawah: sawahMode
          ? { petak: game.petak, timGiliran: game.timGiliran, kaptenId: null, batasKapten: 0, dipilih: game.dipilih }
          : null,
        hasilAkhir: game.hasilAkhir,
        ...tambahan,
      }));
    },
    [daftarSoal, sawahMode, skorTim]
  );

  // Data baru / mode demo dinyalakan -> mulai dari lobi
  useEffect(() => {
    if (!aktif) return;
    g.current = buatGame(sesi, siswa);
    resetSimulasi();
    tampilkan({ batasSoal: 0, jumlahJawab: { sudah: 0, total: siswa.length }, pesanAksi: '' });
  }, [aktif, sesi, siswa, resetSimulasi, tampilkan]);

  const tampilkanSoal = useCallback(
    (idx) => {
      const game = g.current;
      const soal = daftarSoal[idx];
      if (!soal) return;
      game.idx = idx;
      game.fase = 'soal';
      game.reveal = null;
      game.timGiliran = null;
      game.dipilih = null;
      game.revival = eliminasi && (idx + 1) % 3 === 0;
      if (game.revival) game.pemain = game.pemain.map((p) => ({ ...p, tereliminasi: false }));
      game.aktif = game.pemain.filter((p) => !p.tereliminasi);
      game.simulasi = ambilUntukSoal(soal, game.aktif);
      game.mulaiAt = Date.now();
      tampilkan({
        batasSoal: game.mulaiAt + Number(soal.durasi_detik || 30) * 1000,
        jumlahJawab: { sudah: 0, total: game.aktif.length },
      });
    },
    [daftarSoal, eliminasi, ambilUntukSoal, tampilkan]
  );

  const bukaJawaban = useCallback(() => {
    const game = g.current;
    const soal = daftarSoal[game.idx];
    if (game.fase !== 'soal' || !soal) return;

    const kunci = (soal.opsi || []).find((o) => o.is_kunci) || null;
    const peta = new Map();
    game.simulasi.forEach((j) => {
      const poin = sawahMode ? (j.benar ? 100 : 0) : hitungPoinSpeedClash({ benar: j.benar, waktuMs: j.waktu_ms, durasiDetik: soal.durasi_detik });
      peta.set(j.siswa_id, { ...j, poin });
      game.riwayat.push({ siswa_id: j.siswa_id, soal_id: j.soal_id, opsi_id: j.opsi_id, isian: j.isian, waktu_ms: j.waktu_ms, yakin: j.yakin });
    });
    const aktifIds = new Set(game.aktif.map((p) => p.siswa_id));
    game.pemain = game.pemain.map((p) => {
      if (!aktifIds.has(p.siswa_id)) return p;
      const j = peta.get(p.siswa_id);
      return { ...p, poin: p.poin + (j?.poin || 0), tereliminasi: eliminasi ? !j?.benar : p.tereliminasi };
    });

    const benarTercepat = game.simulasi.filter((j) => j.benar).sort((a, b) => a.waktu_ms - b.waktu_ms)[0];
    const timTercepat = benarTercepat ? game.pemain.find((p) => p.siswa_id === benarTercepat.siswa_id)?.tim || null : null;
    game.reveal = {
      soalId: soal.id,
      tipe: soal.tipe,
      kunci: kunci ? { opsiId: soal.tipe === 'isian' ? null : kunci.id, huruf: kunci.huruf, teks: kunci.teks } : null,
      distribusi: (soal.opsi || []).map((o) => ({ opsiId: o.id, jumlah: game.simulasi.filter((j) => j.opsi_id === o.id).length })),
      jumlahMenjawab: game.simulasi.length,
      jumlahBenar: game.simulasi.filter((j) => j.benar).length,
      total: game.aktif.length,
      pembahasan: soal.pembahasan || '',
      timTercepat,
    };
    game.fase = 'reveal';
    if (sawahMode && timTercepat && game.petak.some((p) => !p.tim_pemilik)) {
      game.fase = 'pilih_petak';
      game.timGiliran = timTercepat;
    }
    tampilkan({ batasSoal: 0, jumlahJawab: { sudah: game.simulasi.length, total: game.aktif.length } });
  }, [daftarSoal, sawahMode, eliminasi, tampilkan]);

  const akhiri = useCallback(async () => {
    const game = g.current;
    if (!sesi || game.fase === 'menyimpan') return;
    game.fase = 'menyimpan';
    tampilkan();
    let tersimpan = true;
    let pesan = 'Hasil demo tersimpan ke server';
    try {
      await simpanHasil(sesi.id, {
        peserta: game.pemain.map((p) => ({ siswa_id: p.siswa_id, tim: p.tim, tereliminasi: p.tereliminasi })),
        jawaban: game.riwayat,
      });
      if (game.statusSesi !== 'selesai') {
        await ubahSesi(sesi.id, { status: 'selesai' });
        game.statusSesi = 'selesai';
      }
    } catch (err) {
      tersimpan = false;
      pesan = err.message || 'Gagal menyimpan hasil sesi';
    }
    const pemain = [...game.pemain]
      .sort((a, b) => b.poin - a.poin)
      .map((p, i) => ({ peringkat: i + 1, siswa_id: p.siswa_id, nama: p.nama, tim: p.tim, poin: p.poin }));
    const tim = skorTim(game);
    game.hasilAkhir = { juara: { tim: tim[0] || null, pemain: pemain.slice(0, 3) }, skorAkhir: { pemain, tim }, tersimpan, pesan };
    game.fase = 'selesai';
    tampilkan();
  }, [sesi, skorTim, tampilkan]);

  const lanjut = useCallback(() => {
    const game = g.current;
    if (game.fase === 'selesai' && game.hasilAkhir && !game.hasilAkhir.tersimpan) return akhiri();
    if (game.fase !== 'reveal') return;
    const papanPenuh = sawahMode && !game.petak.some((p) => !p.tim_pemilik);
    if (!papanPenuh && game.idx + 1 < daftarSoal.length) tampilkanSoal(game.idx + 1);
    else akhiri();
  }, [sawahMode, daftarSoal.length, tampilkanSoal, akhiri]);

  const pilihPetak = useCallback(
    async (baris, kolom) => {
      const game = g.current;
      const petak = game.petak.find((p) => p.baris === baris && p.kolom === kolom);
      if (game.fase !== 'pilih_petak' || !petak || petak.tim_pemilik) return;
      try {
        const terbaru = await ubahPetak(sesi.id, petak.id, game.timGiliran);
        game.petak = game.petak.map((p) => (p.id === petak.id ? terbaru : p));
        game.dipilih = { baris, kolom, tim: game.timGiliran, oleh: 'guru' };
        game.timGiliran = null;
        game.fase = 'reveal';
        tampilkan({ pesanAksi: '' });
      } catch (err) {
        tampilkan({ pesanAksi: err.message || 'Gagal merebut petak' });
      }
    },
    [sesi, tampilkan]
  );

  // Jumlah siswa (simulasi) yang sudah menjawab bertambah seiring waktu; waktu habis -> buka jawaban
  useEffect(() => {
    if (!aktif || state.fase !== 'soal' || !state.batasSoal) return undefined;
    const t = setInterval(() => {
      const game = g.current;
      if (Date.now() >= state.batasSoal) {
        bukaJawaban();
        return;
      }
      const lewat = Date.now() - game.mulaiAt;
      const sudah = game.simulasi.filter((j) => j.waktu_ms <= lewat).length;
      setState((prev) =>
        prev.jumlahJawab.sudah === sudah ? prev : { ...prev, jumlahJawab: { sudah, total: game.aktif.length } }
      );
    }, 400);
    return () => clearInterval(t);
  }, [aktif, state.fase, state.batasSoal, bukaJawaban]);

  return {
    ...state,
    mode: 'demo',
    mulai: () => tampilkanSoal(0),
    bukaJawaban,
    lanjut,
    pilihPetak,
  };
}

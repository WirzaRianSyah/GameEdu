// Bagian bersama halaman SpeedClash & RebutSawah: muat sesi, pilih mode (realtime / demo), pintasan Spasi.
import { useCallback, useEffect, useState } from 'react';
import { ambilKuis, ambilSesiByKode, ambilSiswaKelas } from '../services/api';
import { useArena } from './useArena';
import { useArenaDemo } from './useArenaDemo';

export function useHalamanArena(kodeRoom) {
  const [sesi, setSesi] = useState(null);
  const [memuat, setMemuat] = useState(true);
  const [error, setError] = useState('');
  const [mode, setMode] = useState('live');
  const [dataDemo, setDataDemo] = useState(null); // { daftarSoal, siswa }
  const [errorDemo, setErrorDemo] = useState('');

  const muat = useCallback(async () => {
    setMemuat(true);
    setError('');
    try {
      setSesi(await ambilSesiByKode(kodeRoom));
    } catch (err) {
      setError(err.message || 'Gagal memuat sesi');
    } finally {
      setMemuat(false);
    }
  }, [kodeRoom]);

  useEffect(() => {
    muat();
  }, [muat]);

  // Soal (berisi kunci) & daftar siswa hanya dimuat ke browser saat mode demo dipakai
  useEffect(() => {
    if (mode !== 'demo' || !sesi || dataDemo) return;
    let batal = false;
    Promise.all([ambilKuis(sesi.kuis_id), ambilSiswaKelas(sesi.kelas_id)])
      .then(([kuis, siswa]) => {
        if (!batal) setDataDemo({ daftarSoal: kuis.soal || [], siswa });
      })
      .catch((err) => !batal && setErrorDemo(err.message || 'Gagal memuat data demo'));
    return () => {
      batal = true;
    };
  }, [mode, sesi, dataDemo]);

  const live = useArena(kodeRoom, { aktif: mode === 'live' && Boolean(sesi) });
  const demo = useArenaDemo({
    aktif: mode === 'demo' && Boolean(dataDemo),
    sesi,
    daftarSoal: dataDemo?.daftarSoal,
    siswa: dataDemo?.siswa,
  });
  const arena = mode === 'live' ? live : demo;

  const jumlahSoal = mode === 'demo' ? dataDemo?.daftarSoal.length ?? 0 : Number(sesi?.jumlah_soal || 0);

  // Mode hanya bisa diganti di lobi atau setelah permainan selesai
  const gantiMode = useCallback(
    (baru) => {
      if (baru === mode || !['lobi', 'selesai'].includes(arena.fase)) return;
      setErrorDemo('');
      setMode(baru);
    },
    [mode, arena.fase]
  );

  const aksiUtama = useCallback(() => {
    if (arena.fase === 'lobi' && jumlahSoal > 0 && arena.pemain.length > 0) arena.mulai(sesi?.id);
    else if (arena.fase === 'soal') arena.bukaJawaban();
    else if (arena.fase === 'reveal') arena.lanjut();
  }, [arena, sesi, jumlahSoal]);

  useEffect(() => {
    const saatTombol = (e) => {
      if (e.code !== 'Space') return;
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      e.preventDefault();
      aksiUtama();
    };
    window.addEventListener('keydown', saatTombol);
    return () => window.removeEventListener('keydown', saatTombol);
  }, [aksiUtama]);

  return { sesi, memuat, error, muat, arena, mode, gantiMode, jumlahSoal, errorDemo, aksiUtama };
}

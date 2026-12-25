// Hook HP siswa (halaman uji /main/room/:kodeRoom): bergabung ke room, menerima soal, mengirim jawaban.
import { useCallback, useEffect, useRef, useState } from 'react';
import { ambilTokenSiswa } from '../services/api';
import { buatSocket, EVENTS, kirimEvent } from '../services/socket';

const AWAL = {
  koneksi: 'menghubungkan', // menghubungkan | terhubung | terputus | ditolak
  pesan: '',
  pesanAksi: '',
  sesi: null,
  saya: null,
  soal: null,
  batasSoal: 0,
  terkirim: false,
  hasil: null, // answer:result untuk soal aktif
  sawah: null,
  leaderboard: { pemain: [], tim: [] },
  hasilAkhir: null,
};

export function usePemainArena(kodeRoom, { aktif = true } = {}) {
  const [state, setState] = useState(AWAL);
  const socketRef = useRef(null);

  useEffect(() => {
    if (!aktif || !kodeRoom) return undefined;
    const socket = buatSocket(ambilTokenSiswa());
    socketRef.current = socket;
    const ubah = (fn) => setState((prev) => ({ ...prev, ...fn(prev) }));

    // Tersambung (lagi) -> room:join -> server mengirim state terakhir (soal aktif / hasil / papan)
    socket.on('connect', async () => {
      const r = await kirimEvent(socket, EVENTS.ROOM_JOIN, { kodeRoom });
      if (!r.ok) return ubah(() => ({ koneksi: 'ditolak', pesan: r.pesan }));
      const s = r.data;
      ubah(() => ({
        koneksi: 'terhubung',
        pesan: '',
        sesi: s.sesi,
        saya: s.saya,
        soal: s.soal,
        batasSoal: s.soal && s.fase === 'soal' ? Date.now() + s.soal.sisaMs : 0,
        terkirim: s.sudahJawab,
        hasil: s.hasil,
        sawah: s.sawah,
        leaderboard: s.leaderboard,
        hasilAkhir: s.hasilAkhir,
      }));
    });
    socket.on('connect_error', (err) => ubah(() => ({ koneksi: 'terputus', pesan: err.message })));
    socket.on('disconnect', () =>
      ubah((p) => (p.koneksi === 'ditolak' ? {} : { koneksi: 'terputus', pesan: 'Koneksi terputus, menyambung lagi…' }))
    );

    socket.on(EVENTS.QUESTION_SHOW, (soal) =>
      ubah((prev) => ({
        soal,
        batasSoal: Date.now() + soal.sisaMs,
        terkirim: false,
        hasil: null,
        pesanAksi: '',
        saya: prev.saya && soal.revival ? { ...prev.saya, tereliminasi: false } : prev.saya,
      }))
    );
    socket.on(EVENTS.ANSWER_RESULT, (hasil) =>
      ubah((prev) => ({
        hasil,
        batasSoal: 0,
        saya: prev.saya ? { ...prev.saya, poin: hasil.totalPoin, tereliminasi: hasil.tereliminasi } : prev.saya,
      }))
    );
    socket.on(EVENTS.LEADERBOARD_UPDATE, (leaderboard) => ubah(() => ({ leaderboard })));
    socket.on(EVENTS.SAWAH_UPDATE, (s) => ubah(() => ({ sawah: s, pesanAksi: '' })));
    socket.on(EVENTS.GAME_END, (hasilAkhir) => ubah(() => ({ hasilAkhir, batasSoal: 0 })));

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
      setState(AWAL);
    };
  }, [kodeRoom, aktif]);

  const jawab = useCallback(
    async (isi) => {
      if (!state.soal) return;
      const r = await kirimEvent(socketRef.current, EVENTS.ANSWER_SUBMIT, { soalId: state.soal.soalId, ...isi });
      setState((prev) => ({ ...prev, terkirim: r.ok || prev.terkirim, pesanAksi: r.ok ? '' : r.pesan }));
    },
    [state.soal]
  );

  const pilihPetak = useCallback(async (baris, kolom) => {
    const r = await kirimEvent(socketRef.current, EVENTS.SAWAH_PICK, { baris, kolom });
    setState((prev) => ({ ...prev, pesanAksi: r.ok ? '' : r.pesan }));
  }, []);

  return { ...state, jawab, pilihPetak };
}

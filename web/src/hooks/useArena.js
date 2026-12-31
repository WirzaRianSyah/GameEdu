// Hook smartboard (host) untuk permainan realtime: mendengar event Socket.io, menyimpan state,
// dan menyediakan fungsi kirim event. Bentuk kembaliannya sama dengan useArenaDemo agar
// halaman SpeedClash / RebutSawah cukup punya satu tampilan untuk kedua mode.
import { useCallback, useEffect, useRef, useState } from 'react';
import { ambilToken } from '../services/api';
import { buatSocket, EVENTS, kirimEvent } from '../services/socket';

export const STATE_AWAL = {
  koneksi: 'menghubungkan', // menghubungkan | terhubung | terputus | ditolak
  pesan: '',
  pesanAksi: '',
  fase: 'lobi', // lobi | soal | reveal | pilih_petak | menyimpan | selesai
  pemain: [],
  soal: null,
  batasSoal: 0,
  jumlahJawab: { sudah: 0, total: 0 },
  reveal: null,
  leaderboard: { pemain: [], tim: [] },
  sawah: null, // { petak, timGiliran, kaptenId, batasKapten, dipilih }
  hasilAkhir: null,
  alamatLan: [],
};

function gabungPemain(daftar, p) {
  const ada = daftar.some((x) => x.siswa_id === p.siswa_id);
  return ada ? daftar.map((x) => (x.siswa_id === p.siswa_id ? { ...x, ...p } : x)) : [...daftar, p];
}

const bacaSawah = (s) =>
  s ? { ...s, batasKapten: s.sisaKaptenMs ? Date.now() + s.sisaKaptenMs : 0 } : null;

function dariSnapshot(prev, snap) {
  return {
    ...prev,
    koneksi: 'terhubung',
    pesan: '',
    fase: snap.fase,
    pemain: snap.pemain || [],
    soal: snap.soal,
    batasSoal: snap.soal ? Date.now() + snap.soal.sisaMs : 0,
    jumlahJawab: snap.jumlahJawab || prev.jumlahJawab,
    reveal: snap.reveal,
    leaderboard: snap.leaderboard || prev.leaderboard,
    sawah: bacaSawah(snap.sawah),
    hasilAkhir: snap.hasilAkhir,
    alamatLan: snap.alamatLan || [],
  };
}

export function useArena(kodeRoom, { aktif = true } = {}) {
  const [state, setState] = useState(STATE_AWAL);
  const socketRef = useRef(null);

  useEffect(() => {
    if (!aktif || !kodeRoom) return undefined;
    const socket = buatSocket(ambilToken());
    socketRef.current = socket;
    const ubah = (fn) => setState((prev) => ({ ...prev, ...fn(prev) }));

    // Dipanggil saat pertama tersambung dan setiap kali tersambung lagi -> state terakhir dikirim ulang
    socket.on('connect', async () => {
      const r = await kirimEvent(socket, EVENTS.ROOM_JOIN, { kodeRoom });
      if (r.ok) setState((prev) => dariSnapshot(prev, r.data));
      else ubah(() => ({ koneksi: 'ditolak', pesan: r.pesan }));
    });
    socket.on('connect_error', (err) =>
      ubah(() => ({ koneksi: 'terputus', pesan: err.message || 'Tidak bisa terhubung ke server realtime' }))
    );
    socket.on('disconnect', () =>
      ubah((p) => (p.koneksi === 'ditolak' ? {} : { koneksi: 'terputus', pesan: 'Koneksi terputus, mencoba menyambung lagi…' }))
    );

    socket.on(EVENTS.ROOM_PLAYER_JOINED, (p) => ubah((prev) => ({ pemain: gabungPemain(prev.pemain, p) })));
    socket.on(EVENTS.QUESTION_SHOW, (soal) =>
      ubah((prev) => ({
        fase: 'soal',
        soal,
        batasSoal: Date.now() + soal.sisaMs,
        reveal: null,
        sawah: prev.sawah ? { ...prev.sawah, timGiliran: null, kaptenId: null, dipilih: null } : null,
      }))
    );
    socket.on(EVENTS.ANSWER_COUNT, (jumlahJawab) => ubah(() => ({ jumlahJawab })));
    socket.on(EVENTS.ANSWER_REVEAL, (reveal) => ubah(() => ({ fase: 'reveal', reveal, batasSoal: 0 })));
    socket.on(EVENTS.LEADERBOARD_UPDATE, (leaderboard) => ubah(() => ({ leaderboard })));
    socket.on(EVENTS.SAWAH_UPDATE, (s) =>
      ubah((prev) => ({
        sawah: bacaSawah(s),
        fase: s.timGiliran ? 'pilih_petak' : prev.fase === 'pilih_petak' ? 'reveal' : prev.fase,
      }))
    );
    socket.on(EVENTS.GAME_END, (hasilAkhir) => ubah(() => ({ fase: 'selesai', hasilAkhir, batasSoal: 0 })));

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
      setState(STATE_AWAL);
    };
  }, [kodeRoom, aktif]);

  const kirim = useCallback(async (event, data) => {
    const r = await kirimEvent(socketRef.current, event, data);
    setState((prev) => ({ ...prev, pesanAksi: r.ok ? '' : r.pesan }));
    return r;
  }, []);

  return {
    ...state,
    mode: 'live',
    mulai: (sesiId) => kirim(EVENTS.GAME_START, { sesiId }),
    bukaJawaban: () => kirim(EVENTS.ANSWER_REVEAL, { soalId: state.soal?.soalId }),
    lanjut: () => kirim(EVENTS.QUESTION_NEXT, {}),
    pilihPetak: (baris, kolom) => kirim(EVENTS.SAWAH_PICK, { baris, kolom }),
  };
}

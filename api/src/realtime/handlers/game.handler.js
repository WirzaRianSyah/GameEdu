// game:start & question:next (dari smartboard)
import { EVENTS } from '../events.js';
import { lanjut, tampilkanSoal } from '../permainan.js';
import { aman, tolak, wajibHost } from './bantu.js';

export default function daftarkanGame(io, socket) {
  socket.on(
    EVENTS.GAME_START,
    aman(async (data) => {
      const state = wajibHost(socket);
      if (data.sesiId !== undefined && Number(data.sesiId) !== state.sesi.id) throw tolak('sesiId tidak cocok dengan room');
      if (state.fase !== 'lobi') throw tolak('Permainan sudah dimulai');
      if (state.soal.length === 0) throw tolak('Kuis belum punya soal');
      tampilkanSoal(io, state, 0);
      return null;
    })
  );

  socket.on(
    EVENTS.QUESTION_NEXT,
    aman(async () => {
      const state = wajibHost(socket);
      return (await lanjut(io, state)) ?? null;
    })
  );
}

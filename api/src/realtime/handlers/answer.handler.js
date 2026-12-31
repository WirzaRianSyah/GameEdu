// answer:submit (HP) & answer:reveal (smartboard)
import { EVENTS } from '../events.js';
import { bukaJawaban, terimaJawaban } from '../permainan.js';
import { soalAktif } from '../state.js';
import { aman, tolak, wajibHost, wajibSiswa } from './bantu.js';

export default function daftarkanJawaban(io, socket) {
  socket.on(
    EVENTS.ANSWER_SUBMIT,
    aman(async (data) => {
      const state = wajibSiswa(socket);
      const tolakan = terimaJawaban(io, state, socket.data.user.siswaId, data);
      if (tolakan) throw tolak(tolakan);
      return { diterima: true };
    })
  );

  socket.on(
    EVENTS.ANSWER_REVEAL,
    aman(async (data) => {
      const state = wajibHost(socket);
      if (state.fase !== 'soal') throw tolak('Tidak ada soal yang sedang dibuka');
      if (data.soalId !== undefined && Number(data.soalId) !== soalAktif(state)?.id) throw tolak('Soal ini sudah tidak aktif');
      bukaJawaban(io, state);
      return null;
    })
  );
}

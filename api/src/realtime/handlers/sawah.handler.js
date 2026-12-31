// sawah:pick (HP kapten tim, atau smartboard setelah 15 detik)
import { EVENTS } from '../events.js';
import { pilihPetak } from '../permainan.js';
import { aman, roomSocket, tolak } from './bantu.js';

export default function daftarkanSawah(io, socket) {
  socket.on(
    EVENTS.SAWAH_PICK,
    aman(async (data) => {
      const state = roomSocket(socket);
      const tolakan = await pilihPetak(io, state, socket.data.user, data);
      if (tolakan) throw tolak(tolakan);
      return null;
    })
  );
}

import { ambilRoom } from '../state.js';

// Error yang pesannya aman ditampilkan ke klien
export function tolak(pesan) {
  const err = new Error(pesan);
  err.untukKlien = true;
  return err;
}

// Bungkus handler: hasil dikirim lewat acknowledgement { ok, data } / { ok: false, pesan }
export function aman(handler) {
  return async (data, balas) => {
    const kirim = typeof balas === 'function' ? balas : () => {};
    try {
      const hasil = await handler(data ?? {});
      if (typeof hasil === 'string') return kirim({ ok: false, pesan: hasil });
      kirim({ ok: true, data: hasil ?? null });
    } catch (err) {
      if (!err.untukKlien) console.error('[realtime]', err);
      kirim({ ok: false, pesan: err.untukKlien ? err.message : 'Terjadi kesalahan di server' });
    }
  };
}

// Room tempat socket ini sudah bergabung (lewat room:join)
export function roomSocket(socket) {
  const kode = socket.data.kodeRoom;
  const state = kode ? ambilRoom(kode) : null;
  if (!state) throw tolak('Kamu belum bergabung ke room. Kirim room:join dulu');
  return state;
}

export function wajibHost(socket) {
  if (socket.data.user.peran !== 'host') throw tolak('Hanya smartboard / guru yang boleh mengirim event ini');
  return roomSocket(socket);
}

export function wajibSiswa(socket) {
  if (socket.data.user.peran !== 'siswa') throw tolak('Hanya siswa yang boleh mengirim event ini');
  return roomSocket(socket);
}

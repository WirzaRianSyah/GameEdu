// room:join (HP siswa & smartboard) + pemutusan koneksi
import pool from '../../config/db.js';
import * as Sesi from '../../models/sesi.model.js';
import * as Mobile from '../../models/mobile.model.js';
import { EVENTS, roomHost, roomSemua, roomSiswa } from '../events.js';
import { ambilAtauBuatRoom, ambilRoom, ringkasPemain, snapshot } from '../state.js';
import { aman, tolak } from './bantu.js';

export default function daftarkanRoom(io, socket) {
  const user = socket.data.user;

  socket.on(
    EVENTS.ROOM_JOIN,
    aman(async (data) => {
      const kodeRoom = String(data.kodeRoom ?? data.kode_room ?? '').trim();
      if (!/^\d{6}$/.test(kodeRoom)) throw tolak('Kode room harus 6 angka');

      const sesi = await Sesi.ambilSesiByKode(kodeRoom);
      if (!sesi) throw tolak('Room tidak ditemukan');

      if (user.peran === 'host' && sesi.guru_id !== user.guruId) {
        throw tolak('Sesi ini bukan milik akun guru / smartboard ini');
      }
      if (user.peran === 'siswa' && sesi.kelas_id !== user.kelasId) {
        throw tolak('Sesi ini bukan untuk kelasmu');
      }

      // Sesi yang baru selesai masih boleh dibuka lagi (untuk melihat peringkat akhir)
      const lama = ambilRoom(kodeRoom);
      const baruSelesai = lama && lama.sesi.id === sesi.id && lama.fase === 'selesai';
      if (sesi.status !== 'berlangsung' && !baruSelesai) {
        throw tolak(sesi.status === 'selesai' ? 'Sesi sudah selesai' : 'Sesi belum dimulai guru');
      }

      // Pindah room: keluar dari room lama dulu
      if (socket.data.kodeRoom && socket.data.kodeRoom !== kodeRoom) keluarRoom(io, socket);

      const state = await ambilAtauBuatRoom(sesi);
      socket.join(roomSemua(kodeRoom));
      socket.data.kodeRoom = kodeRoom;

      if (user.peran === 'host') {
        socket.join(roomHost(kodeRoom));
        return snapshot(state, user);
      }

      socket.join(roomSiswa(user.siswaId));
      let pemain = state.pemain.get(user.siswaId);
      if (!pemain) {
        if (state.fase === 'selesai' || state.fase === 'menyimpan') throw tolak('Permainan sudah selesai');
        const [[siswa]] = await pool.query('SELECT nama, tim_default FROM siswa WHERE id = ?', [user.siswaId]);
        if (!siswa) throw tolak('Data siswa tidak ditemukan');
        const gabung = await Mobile.gabungSesiSiswa(user.siswaId, user.kelasId, kodeRoom); // simpan peserta_sesi
        if (gabung.errorStatus) throw tolak(gabung.errorPesan);

        pemain = {
          siswa_id: user.siswaId,
          nama: siswa.nama,
          tim: siswa.tim_default,
          poin: 0,
          tereliminasi: false,
          sockets: new Set(),
          urutan: ++state.urutanGabung,
        };
        state.pemain.set(user.siswaId, pemain);
      }
      pemain.sockets.add(socket.id);

      io.to(roomHost(kodeRoom)).emit(EVENTS.ROOM_PLAYER_JOINED, ringkasPemain(state, pemain));
      return snapshot(state, user);
    })
  );

  socket.on('disconnect', () => keluarRoom(io, socket));
}

function keluarRoom(io, socket) {
  const kode = socket.data.kodeRoom;
  const state = kode ? ambilRoom(kode) : null;
  socket.data.kodeRoom = null;
  if (kode) {
    socket.leave(roomSemua(kode));
    socket.leave(roomHost(kode));
  }
  if (!state || socket.data.user.peran !== 'siswa') return;

  const pemain = state.pemain.get(socket.data.user.siswaId);
  if (!pemain) return;
  pemain.sockets.delete(socket.id);
  // Pemain tetap tercatat (poinnya aman); smartboard diberi tahu status online-nya
  if (pemain.sockets.size === 0) {
    io.to(roomHost(kode)).emit(EVENTS.ROOM_PLAYER_JOINED, ringkasPemain(state, pemain));
  }
}

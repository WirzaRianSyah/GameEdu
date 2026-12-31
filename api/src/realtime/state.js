// State permainan realtime, disimpan di memori server: Map kode_room -> state.
// Kunci jawaban hanya ada di sini (state.soal[].opsi[].is_kunci) dan tidak pernah dikirim sebelum dibuka.
import os from 'node:os';
import pool from '../config/db.js';
import * as Sesi from '../models/sesi.model.js';
import { TIM_VALID } from '../models/sesi.model.js';

export const BATAS_PILIH_KAPTEN_MS = 15000;

const rooms = new Map();
const sedangMemuat = new Map();

export const ambilRoom = (kodeRoom) => rooms.get(kodeRoom) || null;

export function hapusRoom(kodeRoom) {
  const state = rooms.get(kodeRoom);
  if (!state) return;
  clearTimeout(state.timerSoal);
  clearTimeout(state.timerHapus);
  rooms.delete(kodeRoom);
}

async function ambilSoalDenganKunci(kuisId) {
  const [soal] = await pool.query(
    'SELECT id, tipe, teks, bloom, kesulitan, durasi_detik, pembahasan FROM soal WHERE kuis_id = ? ORDER BY id ASC',
    [kuisId]
  );
  if (soal.length === 0) return [];
  const [opsi] = await pool.query(
    'SELECT id, soal_id, huruf, teks, is_kunci FROM opsi WHERE soal_id IN (?) ORDER BY huruf ASC',
    [soal.map((s) => s.id)]
  );
  return soal.map((s) => ({
    ...s,
    durasi_detik: Number(s.durasi_detik || 30),
    opsi: opsi
      .filter((o) => o.soal_id === s.id)
      .map((o) => ({ id: o.id, huruf: o.huruf, teks: o.teks, is_kunci: Boolean(o.is_kunci) })),
  }));
}

// Dua klien yang bergabung bersamaan tidak boleh membuat dua state untuk room yang sama
export async function ambilAtauBuatRoom(sesi) {
  const ada = rooms.get(sesi.kode_room);
  if (ada && ada.sesi.id === sesi.id) return ada;
  if (sedangMemuat.has(sesi.kode_room)) return sedangMemuat.get(sesi.kode_room);

  const janji = (async () => {
    const lengkap = await Sesi.ambilSesiLengkap(sesi.id);
    const soal = await ambilSoalDenganKunci(sesi.kuis_id);
    const { peserta: _peserta, petak_sawah: petak, ...infoSesi } = lengkap;
    const state = {
      kodeRoom: sesi.kode_room,
      sesi: infoSesi,
      soal,
      pemain: new Map(), // siswa_id -> { siswa_id, nama, tim, poin, tereliminasi, sockets:Set, urutan }
      urutanGabung: 0,
      fase: 'lobi', // lobi | soal | reveal | pilih_petak | menyimpan | selesai
      idx: -1,
      revival: false,
      mulaiSoalAt: 0,
      timerSoal: null,
      timerHapus: null,
      jawabanSoal: new Map(), // jawaban soal aktif: siswa_id -> jawaban
      hasilSoal: new Map(), // answer:result soal aktif: siswa_id -> payload
      aktifSaatSoal: new Set(), // siswa yang belum tereliminasi saat soal tampil
      riwayatJawaban: [], // semua jawaban yang sudah dibuka, untuk disimpan saat game:end
      reveal: null,
      petak: petak || [],
      timGiliran: null,
      batasKaptenAt: 0,
      sedangPilihPetak: false,
      hasilAkhir: null,
    };
    rooms.set(sesi.kode_room, state);
    return state;
  })();

  sedangMemuat.set(sesi.kode_room, janji);
  try {
    return await janji;
  } finally {
    sedangMemuat.delete(sesi.kode_room);
  }
}

export const soalAktif = (state) => state.soal[state.idx] || null;
export const pakaiEliminasi = (state) =>
  state.sesi.template === 'speed_clash' && state.sesi.mode === 'arena';

// Kapten tim = anggota tim yang paling awal bergabung dan masih tersambung
export function kaptenTim(state, tim) {
  if (!tim) return null;
  const anggota = [...state.pemain.values()]
    .filter((p) => p.tim === tim)
    .sort((a, b) => a.urutan - b.urutan);
  const kapten = anggota.find((p) => p.sockets.size > 0) || anggota[0];
  return kapten ? kapten.siswa_id : null;
}

export function ringkasPemain(state, p) {
  return {
    siswa_id: p.siswa_id,
    nama: p.nama,
    tim: p.tim,
    poin: p.poin,
    tereliminasi: p.tereliminasi,
    online: p.sockets.size > 0,
    kapten: kaptenTim(state, p.tim) === p.siswa_id,
  };
}

export const daftarPemain = (state) =>
  [...state.pemain.values()].sort((a, b) => a.urutan - b.urutan).map((p) => ringkasPemain(state, p));

// question:show — TANPA is_kunci dan tanpa pembahasan
export function payloadSoal(state) {
  const soal = soalAktif(state);
  if (!soal) return null;
  const durasiMs = soal.durasi_detik * 1000;
  return {
    soalId: soal.id,
    nomor: state.idx + 1,
    total: state.soal.length,
    teks: soal.teks,
    tipe: soal.tipe,
    opsi: soal.tipe === 'isian' ? [] : soal.opsi.map(({ id, huruf, teks }) => ({ id, huruf, teks })),
    durasiDetik: soal.durasi_detik,
    sisaMs: Math.max(0, durasiMs - (Date.now() - state.mulaiSoalAt)),
    bloom: soal.bloom,
    kesulitan: soal.kesulitan,
    revival: state.revival,
  };
}

export function hitungJawab(state) {
  return { sudah: state.jawabanSoal.size, total: state.aktifSaatSoal.size };
}

export function skorTim(state) {
  return TIM_VALID.map((tim) => {
    if (state.sesi.template === 'rebut_sawah') {
      const milik = state.petak.filter((p) => p.tim_pemilik === tim);
      return {
        tim,
        poin: milik.reduce((n, p) => n + Number(p.nilai || 0), 0),
        jumlahPetak: milik.length,
      };
    }
    const poin = [...state.pemain.values()]
      .filter((p) => p.tim === tim)
      .reduce((n, p) => n + p.poin, 0);
    return { tim, poin };
  }).sort((a, b) => b.poin - a.poin || (b.jumlahPetak || 0) - (a.jumlahPetak || 0));
}

const urutPoin = (state) =>
  [...state.pemain.values()].sort((a, b) => b.poin - a.poin || a.urutan - b.urutan);

export function payloadLeaderboard(state) {
  return {
    pemain: urutPoin(state)
      .slice(0, 10)
      .map((p) => ({ siswa_id: p.siswa_id, nama: p.nama, tim: p.tim, poin: p.poin, tereliminasi: p.tereliminasi })),
    tim: skorTim(state),
  };
}

export function payloadSawah(state, tambahan = {}) {
  return {
    petak: state.petak,
    timGiliran: state.timGiliran,
    kaptenId: state.fase === 'pilih_petak' ? kaptenTim(state, state.timGiliran) : null,
    sisaKaptenMs: state.fase === 'pilih_petak' ? Math.max(0, state.batasKaptenAt - Date.now()) : 0,
    ...tambahan,
  };
}

export function payloadAkhir(state, { tersimpan, pesan }) {
  const pemain = urutPoin(state).map((p, i) => ({
    peringkat: i + 1,
    siswa_id: p.siswa_id,
    nama: p.nama,
    tim: p.tim,
    poin: p.poin,
  }));
  const tim = skorTim(state);
  return {
    juara: { tim: tim[0] || null, pemain: pemain.slice(0, 3) },
    skorAkhir: { pemain, tim },
    tersimpan,
    pesan,
  };
}

// Alamat IPv4 laptop di Wi-Fi/LAN untuk QR halaman siswa.
// Adapter virtual (VirtualBox 192.168.56.x, VMware, Hyper-V, WSL, Docker) dilewati; Wi-Fi didahulukan.
// Bisa dipaksa lewat IP_LAN di api/.env kalau tebakan salah.
const ADAPTER_VIRTUAL = /vmware|virtualbox|vbox|hyper-v|vethernet|wsl|docker|loopback|bluetooth/i;
export function alamatLan() {
  if (process.env.IP_LAN) return [process.env.IP_LAN.trim()];
  const semua = [];
  for (const [nama, daftar] of Object.entries(os.networkInterfaces())) {
    for (const iface of daftar || []) {
      if (iface.family !== 'IPv4' || iface.internal) continue;
      if (ADAPTER_VIRTUAL.test(nama) || iface.address.startsWith('192.168.56.')) continue;
      const skor = /wi-?fi|wlan|wireless/i.test(nama) ? 0 : /ethernet|eth|en\d/i.test(nama) ? 1 : 2;
      semua.push({ ip: iface.address, skor });
    }
  }
  return semua.sort((a, b) => a.skor - b.skor).map((x) => x.ip);
}

// State terakhir untuk klien yang (kembali) bergabung: smartboard refresh / HP refresh
export function snapshot(state, user) {
  const umum = {
    sesi: {
      id: state.sesi.id,
      nama: state.sesi.nama,
      template: state.sesi.template,
      mode: state.sesi.mode,
      kode_room: state.kodeRoom,
      kuis_judul: state.sesi.kuis_judul,
      kelas_nama: state.sesi.kelas_nama,
      jumlah_soal: state.soal.length,
    },
    fase: state.fase,
    soal: ['soal', 'reveal', 'pilih_petak'].includes(state.fase) ? payloadSoal(state) : null,
    leaderboard: payloadLeaderboard(state),
    sawah: state.sesi.template === 'rebut_sawah' ? payloadSawah(state) : null,
    hasilAkhir: state.hasilAkhir,
  };

  if (user.peran === 'host') {
    return {
      ...umum,
      peran: 'host',
      pemain: daftarPemain(state),
      jumlahJawab: hitungJawab(state),
      reveal: state.reveal,
      alamatLan: alamatLan(),
    };
  }

  const saya = state.pemain.get(user.siswaId);
  return {
    ...umum,
    peran: 'siswa',
    saya: saya ? ringkasPemain(state, saya) : null,
    sudahJawab: state.jawabanSoal.has(user.siswaId),
    hasil: state.hasilSoal.get(user.siswaId) || null,
  };
}

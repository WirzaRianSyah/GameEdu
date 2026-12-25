// Alur permainan: tampilkan soal -> terima jawaban -> buka jawaban -> (pilih petak) -> soal berikutnya -> selesai.
// Dipanggil oleh handler event dan oleh timer server (waktu habis).
import * as Sesi from '../models/sesi.model.js';
import { EVENTS, roomHost, roomSemua, roomSiswa } from './events.js';
import {
  BATAS_PILIH_KAPTEN_MS,
  hapusRoom,
  hitungJawab,
  kaptenTim,
  pakaiEliminasi,
  payloadAkhir,
  payloadLeaderboard,
  payloadSawah,
  payloadSoal,
  soalAktif,
} from './state.js';

const SIMPAN_ROOM_SELESAI_MS = 30 * 60 * 1000;
const TOLERANSI_TELAT_MS = 1000;

export const petakKosong = (state) => state.petak.filter((p) => !p.tim_pemilik).length;

export function tampilkanSoal(io, state, idx) {
  clearTimeout(state.timerSoal);
  state.idx = idx;
  state.fase = 'soal';
  state.reveal = null;
  state.timGiliran = null;
  state.jawabanSoal = new Map();
  state.hasilSoal = new Map();

  // Mode arena Speed Clash: setiap soal ke-3, 6, 9, ... semua siswa hidup lagi
  state.revival = pakaiEliminasi(state) && (idx + 1) % 3 === 0;
  if (state.revival) state.pemain.forEach((p) => { p.tereliminasi = false; });

  state.aktifSaatSoal = new Set(
    [...state.pemain.values()].filter((p) => !p.tereliminasi).map((p) => p.siswa_id)
  );
  state.mulaiSoalAt = Date.now();

  const soal = soalAktif(state);
  state.timerSoal = setTimeout(() => bukaJawaban(io, state), soal.durasi_detik * 1000 + 500);

  io.to(roomSemua(state.kodeRoom)).emit(EVENTS.QUESTION_SHOW, payloadSoal(state));
  io.to(roomHost(state.kodeRoom)).emit(EVENTS.ANSWER_COUNT, hitungJawab(state));
}

function cekBenar(soal, { opsiId, isian }) {
  if (soal.tipe === 'isian') {
    const teks = isian === undefined || isian === null ? '' : String(isian).trim();
    const kunci = String(soal.opsi.find((o) => o.is_kunci)?.teks || '').trim().toLowerCase();
    return { opsiId: null, isian: teks ? teks.slice(0, 255) : null, benar: Boolean(teks && kunci && teks.toLowerCase() === kunci) };
  }
  const opsi = soal.opsi.find((o) => Number(o.id) === Number(opsiId));
  if (!opsi) return null;
  return { opsiId: opsi.id, isian: null, benar: opsi.is_kunci };
}

// Mengembalikan pesan penolakan (string) atau null kalau jawaban diterima
export function terimaJawaban(io, state, siswaId, data) {
  const soal = soalAktif(state);
  if (state.fase !== 'soal' || !soal) return 'Tidak ada soal yang sedang dibuka';
  if (Number(data?.soalId) !== soal.id) return 'Soal ini sudah tidak aktif';

  const pemain = state.pemain.get(siswaId);
  if (!pemain) return 'Kamu belum bergabung ke room ini';
  if (!state.aktifSaatSoal.has(siswaId)) {
    return pemain.tereliminasi ? 'Kamu tereliminasi, tunggu revival di soal kelipatan 3' : 'Kamu bergabung setelah soal dibuka, tunggu soal berikutnya';
  }
  if (state.jawabanSoal.has(siswaId)) return 'Kamu sudah menjawab soal ini';

  // Waktu dihitung server dari saat question:show, bukan dari HP
  const durasiMs = soal.durasi_detik * 1000;
  const lewatMs = Date.now() - state.mulaiSoalAt;
  if (lewatMs > durasiMs + TOLERANSI_TELAT_MS) return 'Waktu menjawab sudah habis';
  const waktuMs = Math.min(durasiMs, Math.max(0, Math.round(lewatMs)));

  const hasil = cekBenar(soal, data || {});
  if (!hasil) return 'Pilihan jawaban tidak valid';
  if (soal.tipe === 'isian' && !hasil.isian) return 'Jawaban isian masih kosong';

  const poin = Sesi.hitungPoin({ template: state.sesi.template, benar: hasil.benar, waktuMs, durasiDetik: soal.durasi_detik });
  state.jawabanSoal.set(siswaId, {
    siswa_id: siswaId,
    soal_id: soal.id,
    opsi_id: hasil.opsiId,
    isian: hasil.isian,
    benar: hasil.benar,
    waktu_ms: waktuMs,
    yakin: Sesi.YAKIN_VALID.includes(data?.yakin) ? data.yakin : 'cukup',
    poin,
  });

  io.to(roomHost(state.kodeRoom)).emit(EVENTS.ANSWER_COUNT, hitungJawab(state));
  return null;
}

export function bukaJawaban(io, state) {
  const soal = soalAktif(state);
  if (state.fase !== 'soal' || !soal) return;
  clearTimeout(state.timerSoal);
  state.fase = 'reveal';

  const kunci = soal.opsi.find((o) => o.is_kunci) || null;
  const jawaban = [...state.jawabanSoal.values()];
  state.riwayatJawaban.push(...jawaban);

  for (const siswaId of state.aktifSaatSoal) {
    const p = state.pemain.get(siswaId);
    if (!p) continue;
    const j = state.jawabanSoal.get(siswaId);
    if (j) p.poin += j.poin;
    if (pakaiEliminasi(state) && (!j || !j.benar)) p.tereliminasi = true;

    const hasil = {
      soalId: soal.id,
      menjawab: Boolean(j),
      benar: Boolean(j?.benar),
      poin: j?.poin || 0,
      totalPoin: p.poin,
      kunci: soal.tipe === 'isian' ? kunci?.teks || '' : kunci?.huruf || '',
      kunciTeks: soal.tipe === 'isian' ? kunci?.teks || '' : `${kunci?.huruf}. ${kunci?.teks}`,
      pembahasan: soal.pembahasan || '',
      waktuMs: j?.waktu_ms ?? null,
      tereliminasi: p.tereliminasi,
    };
    state.hasilSoal.set(siswaId, hasil);
    io.to(roomSiswa(siswaId)).emit(EVENTS.ANSWER_RESULT, hasil);
  }

  const benarTercepat = jawaban.filter((j) => j.benar).sort((a, b) => a.waktu_ms - b.waktu_ms)[0];
  const timTercepat = benarTercepat ? state.pemain.get(benarTercepat.siswa_id)?.tim || null : null;

  state.reveal = {
    soalId: soal.id,
    tipe: soal.tipe,
    kunci: kunci ? { opsiId: soal.tipe === 'isian' ? null : kunci.id, huruf: kunci.huruf, teks: kunci.teks } : null,
    distribusi: soal.opsi.map((o) => ({ opsiId: o.id, jumlah: jawaban.filter((j) => j.opsi_id === o.id).length })),
    jumlahMenjawab: jawaban.length,
    jumlahBenar: jawaban.filter((j) => j.benar).length,
    total: state.aktifSaatSoal.size,
    pembahasan: soal.pembahasan || '',
    timTercepat,
  };
  io.to(roomHost(state.kodeRoom)).emit(EVENTS.ANSWER_REVEAL, state.reveal);
  io.to(roomSemua(state.kodeRoom)).emit(EVENTS.LEADERBOARD_UPDATE, payloadLeaderboard(state));

  // Rebut Sawah: tim dengan jawaban benar tercepat berhak memilih 1 petak kosong
  if (state.sesi.template === 'rebut_sawah' && timTercepat && petakKosong(state) > 0) {
    state.fase = 'pilih_petak';
    state.timGiliran = timTercepat;
    state.batasKaptenAt = Date.now() + BATAS_PILIH_KAPTEN_MS;
    io.to(roomSemua(state.kodeRoom)).emit(EVENTS.SAWAH_UPDATE, payloadSawah(state));
  }
}

// Mengembalikan pesan penolakan atau null kalau petak berhasil direbut
export async function pilihPetak(io, state, user, data) {
  if (state.sesi.template !== 'rebut_sawah') return 'Sesi ini bukan Rebut Sawah';
  if (state.fase !== 'pilih_petak' || !state.timGiliran) return 'Belum ada tim yang berhak memilih petak';
  if (state.sedangPilihPetak) return 'Petak sedang disimpan, tunggu sebentar';

  if (user.peran === 'siswa') {
    if (kaptenTim(state, state.timGiliran) !== user.siswaId) return 'Hanya kapten tim yang berhak yang boleh memilih petak';
  } else {
    const sisa = state.batasKaptenAt - Date.now();
    if (sisa > 0) return `Tunggu kapten memilih (${Math.ceil(sisa / 1000)} detik lagi)`;
  }

  const baris = Number(data?.baris);
  const kolom = Number(data?.kolom);
  const petak = state.petak.find((p) => p.baris === baris && p.kolom === kolom);
  if (!petak) return 'Petak tidak ditemukan';
  if (petak.tim_pemilik) return 'Petak sudah dimiliki tim lain, pilih petak kosong';

  state.sedangPilihPetak = true;
  try {
    const tim = state.timGiliran;
    const tersimpan = await Sesi.ubahPemilikPetak(state.sesi.id, petak.id, tim);
    if (!tersimpan) return 'Petak gagal disimpan';
    Object.assign(petak, tersimpan);

    state.fase = 'reveal';
    state.timGiliran = null;
    io.to(roomSemua(state.kodeRoom)).emit(
      EVENTS.SAWAH_UPDATE,
      payloadSawah(state, { dipilih: { baris, kolom, tim, oleh: user.peran === 'siswa' ? 'kapten' : 'guru' } })
    );
    io.to(roomSemua(state.kodeRoom)).emit(EVENTS.LEADERBOARD_UPDATE, payloadLeaderboard(state));
    return null;
  } finally {
    state.sedangPilihPetak = false;
  }
}

// Simpan hasil memakai fungsi yang sama dengan POST /api/sesi/:id/hasil, lalu status sesi = selesai
export async function akhiriPermainan(io, state) {
  if (state.fase === 'menyimpan') return;
  clearTimeout(state.timerSoal);
  state.fase = 'menyimpan';

  let tersimpan = true;
  let pesan = 'Hasil tersimpan ke server';
  try {
    await Sesi.simpanHasilSesi(state.sesi, {
      peserta: [...state.pemain.values()].map((p) => ({ siswa_id: p.siswa_id, tim: p.tim, tereliminasi: p.tereliminasi })),
      jawaban: state.riwayatJawaban,
    });
    if (state.sesi.status !== 'selesai') {
      await Sesi.ubahSesi(state.sesi.id, { status: 'selesai' });
      state.sesi.status = 'selesai';
    }
  } catch (err) {
    console.error('[realtime] gagal menyimpan hasil sesi', state.sesi.id, err);
    tersimpan = false;
    pesan = 'Hasil gagal disimpan ke server. Tekan "Coba simpan lagi" di smartboard';
  }

  state.fase = 'selesai';
  state.hasilAkhir = payloadAkhir(state, { tersimpan, pesan });
  io.to(roomSemua(state.kodeRoom)).emit(EVENTS.GAME_END, state.hasilAkhir);

  clearTimeout(state.timerHapus);
  state.timerHapus = setTimeout(() => hapusRoom(state.kodeRoom), SIMPAN_ROOM_SELESAI_MS);
}

export function lanjut(io, state) {
  if (state.fase === 'selesai') {
    // Penyimpanan sebelumnya gagal -> coba lagi
    if (state.hasilAkhir && !state.hasilAkhir.tersimpan) return akhiriPermainan(io, state);
    return 'Permainan sudah selesai';
  }
  if (state.fase === 'pilih_petak') return 'Tim pemenang giliran belum memilih petak';
  if (state.fase !== 'reveal') return 'Buka jawaban dulu sebelum lanjut';

  const papanPenuh = state.sesi.template === 'rebut_sawah' && petakKosong(state) === 0;
  if (!papanPenuh && state.idx + 1 < state.soal.length) {
    tampilkanSoal(io, state, state.idx + 1);
    return null;
  }
  return akhiriPermainan(io, state);
}

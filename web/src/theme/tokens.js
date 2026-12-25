// Warna resmi tim DOLAN — jangan diubah
export const TIM = {
  A: { kode: 'A', nama: 'Komering', bg: '#A5B4FC', fg: '#1E1B4B', ikon: '⛵' },
  B: { kode: 'B', nama: 'Ogan', bg: '#FDBA74', fg: '#431407', ikon: '🌾' },
  C: { kode: 'C', nama: 'Lematang', bg: '#5EEAD4', fg: '#042F2E', ikon: '🌊' },
  D: { kode: 'D', nama: 'Musi', bg: '#F9A8D4', fg: '#500724', ikon: '🐟' },
};

export const KODE_TIM = ['A', 'B', 'C', 'D'];

export function infoTim(kode) {
  const huruf = String(kode || 'A').toUpperCase();
  return TIM[huruf] || TIM.A;
}

// Gaya pilihan jawaban A-D: huruf + bentuk + warna (dipakai smartboard OptionTile & HP siswa)
export const GAYA_OPSI = {
  A: { bentuk: '▲', namaBentuk: 'Segitiga', bg: 'bg-rose-600', border: 'border-rose-400', bar: 'bg-rose-300' },
  B: { bentuk: '◆', namaBentuk: 'Belah ketupat', bg: 'bg-sky-600', border: 'border-sky-400', bar: 'bg-sky-300' },
  C: { bentuk: '●', namaBentuk: 'Lingkaran', bg: 'bg-amber-500 text-slate-950', border: 'border-amber-300', bar: 'bg-amber-200' },
  D: { bentuk: '■', namaBentuk: 'Kotak', bg: 'bg-emerald-600', border: 'border-emerald-400', bar: 'bg-emerald-300' },
};

export const LEVEL_BLOOM = ['C1', 'C2', 'C3', 'C4', 'C5', 'C6'];

export const NAMA_TEMPLATE = {
  speed_clash: 'Speed Clash',
  rebut_sawah: 'Rebut Sawah',
};

export const NAMA_MODE = {
  latihan: 'Latihan',
  arena: 'Arena',
};

export const NAMA_TIPE_SOAL = {
  pg: 'Pilihan ganda',
  bs: 'Benar / Salah',
  isian: 'Isian singkat',
};

export const NAMA_KESULITAN = {
  mudah: 'Mudah',
  sedang: 'Sedang',
  sulit: 'Sulit',
};

export const DAFTAR_MAPEL = [
  'Matematika',
  'IPA',
  'Fisika',
  'Kimia',
  'Biologi',
  'Bahasa Indonesia',
  'Bahasa Inggris',
  'Sejarah',
  'Informatika',
];

// Rute layar smartboard berdasarkan template dan kode room
export function urlSmartboard(sesi) {
  const jalur = sesi?.template === 'rebut_sawah' ? 'sawah' : 'speed';
  return `/arena/${jalur}/${sesi?.kode_room || ''}`;
}

// Alamat halaman uji siswa. Smartboard dibuka di localhost -> pakai IP Wi-Fi laptop dari server.
export function alamatHalamanSiswa(alamatLan = []) {
  if (typeof window === 'undefined') return '/main';
  const { protocol, hostname, port } = window.location;
  const lokal = ['localhost', '127.0.0.1', '::1', '[::1]'].includes(hostname);
  const host = lokal && alamatLan[0] ? alamatLan[0] : hostname;
  return `${protocol}//${host}${port ? `:${port}` : ''}/main`;
}

export function formatTanggal(teks) {
  if (!teks) return 'Belum dijadwalkan';
  const normal = String(teks).replace(' ', 'T');
  const d = new Date(normal);
  if (Number.isNaN(d.getTime())) return teks;
  return d.toLocaleString('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

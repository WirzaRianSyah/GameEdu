// Data contoh (dummy). Nanti diganti dengan data dari backend/API.

export const soalAwal = [
  { id: 1, level: 'C1', teks: 'Berapa jumlah sisi pada segitiga?', tipe: 'Pilihan ganda' },
  { id: 2, level: 'C2', teks: 'Bangun datar yang semua sisinya sama panjang adalah...', tipe: 'Pilihan ganda' },
  { id: 3, level: 'C3', teks: 'Keliling persegi dengan sisi 5 cm adalah...', tipe: 'Isian singkat' },
  { id: 4, level: 'C4', teks: 'Mengapa persegi termasuk persegi panjang, tetapi tidak sebaliknya?', tipe: 'Pilihan ganda' },
]

export const modeGame = [
  { kode: 'SC', nama: 'Speed Clash', ket: 'Adu cepat menjawab, cocok untuk pemanasan', warna: 'bg-amber-200' },
  { kode: 'TG', nama: 'Territory Grid', ket: 'Rebut petak dengan menjawab benar', warna: 'bg-indigo-200' },
]

export const notifikasi = [
  { ikon: '✅', judul: 'Sesi selesai', ket: 'Speed Clash · Kelas 5A' },
  { ikon: '⚠️', judul: '4 soal perlu review', ket: 'Level C3–C4' },
  { ikon: '🖥️', judul: 'Smartboard terhubung', ket: 'Ruang 5A' },
]

export const levelBloom = [
  'C1 · Mengingat', 'C2 · Memahami', 'C3 · Menerapkan',
  'C4 · Menganalisis', 'C5 · Mengevaluasi', 'C6 · Mencipta',
]

export const daftarMapel = ['Matematika', 'IPA', 'Bahasa Indonesia', 'Bahasa Inggris']

export const daftarKelas = ['Kelas 4A', 'Kelas 4B', 'Kelas 5A', 'Kelas 5B']

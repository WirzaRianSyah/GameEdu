// Data contoh (dummy). Nanti diganti dengan data dari backend/API.

export const sesiAwal = [
  { id: 1, nama: 'Pemanasan Bab 3', ket: 'Bab 3 · Barisan dan deret', kelas: 'XI IPA 2', mode: 'Speed Clash', perangkat: 'Smartboard', jumlahSoal: 10, jadwal: 'Hari ini, 07.30', status: 'berlangsung', kode: 'PMN3AB' },
  { id: 2, nama: 'Turnamen fungsi', ket: 'Bab 2 · Fungsi', kelas: 'X IPA 1', mode: 'Rebut Sawah', perangkat: 'Smartboard', jumlahSoal: 15, jadwal: 'Kamis 3 Des, 09.00', status: 'terjadwal', kode: 'TRN2FG' },
  { id: 3, nama: 'Remedial Bab 3', ket: 'Bab 3 · Barisan dan deret', kelas: 'XI IPA 2', mode: 'Speed Clash', perangkat: 'Smartboard', jumlahSoal: 10, jadwal: 'Jumat 4 Des, 10.15', status: 'terjadwal', kode: 'RMD3BD' },
  { id: 4, nama: 'Kuis gerak manusia', ket: 'Sistem gerak manusia', kelas: 'XI IPA 1', mode: 'Speed Clash', perangkat: 'Smartboard', jumlahSoal: 10, jadwal: 'Senin 30 Nov, 08.00', status: 'selesai', kode: 'KGM01X' },
  { id: 5, nama: 'Rebut Sawah eksponen', ket: 'Bab 1 · Eksponen dan logaritma', kelas: 'X IPA 1', mode: 'Rebut Sawah', perangkat: 'Smartboard', jumlahSoal: 12, jadwal: '', status: 'draft', kode: 'RSE1LG' },
]

export const soalAwal = [
  { id: 1, pertanyaan: 'Berapakah hasil dari 3 + 4 × 2?', mapel: 'Matematika', kelas: 'Kelas 5A', level: 'C3 · Menerapkan', jawaban: '11' },
  { id: 2, pertanyaan: 'Sebutkan 3 sifat bangun datar persegi.', mapel: 'Matematika', kelas: 'Kelas 4A', level: 'C1 · Mengingat', jawaban: 'Empat sisi sama panjang, empat sudut siku-siku, diagonal sama panjang' },
  { id: 3, pertanyaan: 'Apa fungsi akar pada tumbuhan?', mapel: 'IPA', kelas: 'Kelas 5B', level: 'C2 · Memahami', jawaban: 'Menyerap air dan mineral dari tanah' },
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

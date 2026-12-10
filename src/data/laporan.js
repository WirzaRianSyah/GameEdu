// Data & perhitungan untuk halaman Laporan dan Dashboard.
// Hasil sesi masih dummy (dibuat dari angka acak yang selalu sama),
// nanti diganti dengan data jawaban asli dari backend/API.

import { kelasList } from './kelas'
import { siswaAwal } from './Siswa'

// Riwayat sesi yang sudah selesai sebelumnya (arsip).
// Sesi berstatus "selesai" dari halaman Sesi Game otomatis ikut ditampilkan juga.
export const riwayatSesi = [
  { id: 'r1', nama: 'Kuis eksponen dasar', ket: 'Bab 1 · Eksponen dan logaritma', kelas: 'X IPA 1', mode: 'Speed Clash', jumlahSoal: 10, jadwal: 'Senin 16 Nov, 08.00', tanggal: '2026-11-16', status: 'selesai' },
  { id: 'r2', nama: 'Territory Grid fungsi', ket: 'Bab 2 · Fungsi', kelas: 'X IPA 1', mode: 'Territory Grid', jumlahSoal: 12, jadwal: 'Kamis 19 Nov, 09.00', tanggal: '2026-11-19', status: 'selesai' },
  { id: 'r3', nama: 'Latihan barisan aritmetika', ket: 'Bab 3 · Barisan dan deret', kelas: 'XI IPA 2', mode: 'Speed Clash', jumlahSoal: 10, jadwal: 'Senin 23 Nov, 07.30', tanggal: '2026-11-23', status: 'selesai' },
  { id: 'r4', nama: 'Kuis reaksi kimia', ket: 'Reaksi redoks', kelas: 'XI IPA 1', mode: 'Speed Clash', jumlahSoal: 8, jadwal: 'Rabu 25 Nov, 10.00', tanggal: '2026-11-25', status: 'selesai' },
  { id: 'r5', nama: 'Turnamen sel & jaringan', ket: 'Sel dan jaringan', kelas: 'XII IPA 3', mode: 'Territory Grid', jumlahSoal: 15, jadwal: 'Jumat 27 Nov, 13.00', tanggal: '2026-11-27', status: 'selesai' },
]

// Gabungkan arsip + sesi selesai dari state aplikasi (tanpa dobel), terbaru di atas
export function daftarSesiSelesai(sesi = []) {
  const dariApp = sesi.filter((s) => s.status === 'selesai')
  const ids = new Set(dariApp.map((s) => String(s.id)))
  return [...dariApp, ...riwayatSesi.filter((r) => !ids.has(String(r.id)))]
}

// Angka acak 0–1 yang selalu sama untuk "benih" yang sama
const acak = (n) => {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453
  return x - Math.floor(x)
}
const benihDari = (teks) =>
  String(teks).split('').reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 100000, 7)

// Ambil siswa sesuai nama kelas. Kalau kelas tidak dikenal, pakai 30 siswa contoh.
export function siswaUntukKelas(namaKelas) {
  const k = kelasList.find((x) => x.nama === namaKelas)
  return k ? siswaAwal.filter((s) => s.kelasId === k.id) : siswaAwal.slice(0, 30)
}

// Hitung hasil satu sesi: nilai tiap siswa + persentase benar tiap soal
export function hitungHasilSesi(s) {
  const jumlahSoal = Number(s.jumlahSoal) || 10
  const benih = benihDari(s.id)
  const siswa = siswaUntukKelas(s.kelas)

  // Tingkat kesulitan tiap soal (0 = mudah, 1 = sulit)
  const sulit = Array.from({ length: jumlahSoal }, (_, i) => acak(benih + i * 13) * 0.6)

  const peserta = []
  let tidakHadir = 0

  siswa.forEach((sw, idx) => {
    if (sw.akun !== 'Aktif') { tidakHadir++; return }
    const kemampuan = (sw.nilai ?? 70) / 100
    const jawaban = sulit.map((d, q) => acak(benih + idx * 101 + q * 7) < kemampuan + 0.25 - d)
    const benar = jawaban.filter(Boolean).length
    const waktu = Math.round(4 + acak(benih + idx * 3) * 14) // rata-rata detik per soal
    const nilai = Math.round((benar / jumlahSoal) * 100)
    peserta.push({
      id: sw.id,
      nama: sw.nama,
      nis: sw.nis,
      tim: sw.tim,
      benar,
      salah: jumlahSoal - benar,
      nilai,
      waktu,
      skor: benar * 100 + Math.max(0, 20 - waktu) * 5 * benar,
      jawaban,
    })
  })

  const perSoal = sulit.map((_, q) => {
    const jml = peserta.filter((p) => p.jawaban[q]).length
    return { nomor: q + 1, persen: peserta.length ? Math.round((jml / peserta.length) * 100) : 0 }
  })

  return { peserta, perSoal, tidakHadir, jumlahSoal }
}

// "C3 · Menerapkan" atau "C3" -> "C3"
export const kodeLevel = (level = '') => String(level).slice(0, 2).toUpperCase()

// Rata-rata yang aman untuk array kosong
export const rata = (arr) => (arr.length ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : 0)

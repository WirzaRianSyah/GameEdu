import { createContext, useContext, useEffect, useState } from 'react'

// Nilai bawaan pengaturan. Dipakai saat pertama kali dibuka atau saat "Kembalikan ke default".
export const pengaturanDefault = {
  // Profil guru
  namaGuru: 'Guru',
  mapel: 'Matematika',
  sekolah: 'SMA Negeri 1 Contoh',
  email: '',

  // Preferensi game
  durasiDefault: 30,          // detik per soal
  modeDefault: 'Speed Clash', // template sesi bawaan
  kkm: 75,                    // batas tuntas di Laporan
  tampilkanPeringkat: true,   // papan peringkat di smartboard
  efekSuara: true,

  // Notifikasi di Beranda
  notifSesi: true,
  notifSiswa: true,
  notifSoal: true,
}

const KUNCI = 'gameedu-pengaturan'

// Baca dari localStorage dengan aman (bisa gagal di mode privat / diblokir browser)
function muat() {
  try {
    const simpanan = JSON.parse(localStorage.getItem(KUNCI))
    return { ...pengaturanDefault, ...simpanan }
  } catch {
    return pengaturanDefault
  }
}

const PengaturanContext = createContext(null)

// Bungkus aplikasi dengan provider ini supaya semua halaman bisa membaca pengaturan
export function PengaturanProvider({ children }) {
  const [pengaturan, setPengaturan] = useState(muat)

  useEffect(() => {
    try {
      localStorage.setItem(KUNCI, JSON.stringify(pengaturan))
    } catch {
      // abaikan: pengaturan tetap berlaku selama halaman terbuka
    }
  }, [pengaturan])

  const simpan = (baru) => setPengaturan((lama) => ({ ...lama, ...baru }))
  const reset = () => setPengaturan(pengaturanDefault)

  return (
    <PengaturanContext.Provider value={{ pengaturan, simpan, reset }}>
      {children}
    </PengaturanContext.Provider>
  )
}

// Cara pakai di komponen: const { pengaturan } = usePengaturan()
export function usePengaturan() {
  const ctx = useContext(PengaturanContext)
  if (!ctx) throw new Error('usePengaturan harus dipakai di dalam <PengaturanProvider>')
  return ctx
}

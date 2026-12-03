import { useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import GuruLayout from './layouts/GuruLayout'
import Dashboard from './pages/guru/Dashboard'
import BankSoal from './pages/guru/BankSoal'
import TambahSoal from './pages/guru/TambahSoal'
import SesiGame from './pages/guru/SesiGame.jsx'
import BuatSesi from './pages/guru/BuatSesi'
import KelasSiswa from './pages/guru/Kelas & siswa'
import Placeholder from './pages/guru/Placeholder'
import { soalAwal, sesiAwal } from './data/dummy'

export default function App() {
  // Data disimpan di state dulu (belum ada backend/database)
  const [soal, setSoal] = useState(soalAwal)
  const [sesi, setSesi] = useState(sesiAwal)

  const tambahSoal = (baru) => setSoal((lama) => [{ ...baru, id: Date.now() }, ...lama])
  const hapusSoal = (id) => setSoal((lama) => lama.filter((s) => s.id !== id))

  const buatSesi = (baru) => setSesi((lama) => [{ ...baru, id: Date.now() }, ...lama])
  const ubahSesi = (id, data) =>
    setSesi((lama) => lama.map((s) => (s.id === id ? { ...s, ...data } : s)))
  const hapusSesi = (id) => setSesi((lama) => lama.filter((s) => s.id !== id))
  const duplikatSesi = (asli) =>
    setSesi((lama) => [
      {
        ...asli,
        id: Date.now(),
        nama: `${asli.nama} (salinan)`,
        status: 'draft',
        jadwal: '',
        kode: Math.random().toString(36).slice(2, 8).toUpperCase(),
      },
      ...lama,
    ])
  const ubahStatusSesi = (id, status) =>
    setSesi((lama) => lama.map((s) => (s.id === id ? { ...s, status } : s)))

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/guru/dashboard" replace />} />

        <Route path="/guru" element={<GuruLayout />}>
          <Route path="dashboard" element={<Dashboard soal={soal} sesi={sesi} />} />
          <Route path="soal" element={<BankSoal soal={soal} onHapus={hapusSoal} />} />
          <Route path="soal/tambah" element={<TambahSoal onSimpan={tambahSoal} />} />
<<<<<<< HEAD
          <Route path="sesi" element={<BuatSesi sesi={sesi} onBuat={buatSesi} />} />
          <Route path="kelas" element={<KelasSiswa />} />
=======

          {/* Daftar sesi (tampilan screenshot) */}
          <Route
            path="sesi"
            element={
              <SesiGame
                sesi={sesi}
                onHapus={hapusSesi}
                onDuplikat={duplikatSesi}
                onUbahStatus={ubahStatusSesi}
              />
            }
          />
          {/* Form buat sesi (halaman lama) */}
          <Route path="sesi/buat" element={<BuatSesi sesi={sesi} onBuat={buatSesi} onUbah={ubahSesi} />} />

          <Route path="kelas" element={<Placeholder judul="Kelas & siswa" />} />
>>>>>>> a0cc0dd4dbd88867fa2dd6f87483cbac2f686b6f
          <Route path="laporan" element={<Placeholder judul="Laporan" />} />
          <Route path="pengaturan" element={<Placeholder judul="Pengaturan" />} />
        </Route>

        <Route path="*" element={<Navigate to="/guru/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
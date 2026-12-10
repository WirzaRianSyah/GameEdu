
import { useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'

import GuruLayout from './layouts/GuruLayout'
import Dashboard from './pages/guru/Dashboard'
import BankSoal from './pages/guru/BankSoal'
import TambahSoal from './pages/guru/TambahSoal'
import SesiGame from './pages/guru/SesiGame.jsx'
import BuatSesi from './pages/guru/BuatSesi'
import KelasSiswa from './pages/guru/Kelas & siswa'
import Laporan from './pages/guru/Laporan'
import Pengaturan from './pages/guru/Pengaturan'
import { PengaturanProvider } from './context/PengaturanContext'

import { soalAwal, sesiAwal } from './data/dummy'

export default function App() {
  // Data bank soal
  const [soal, setSoal] = useState(soalAwal)

  // Data sesi game
  const [sesi, setSesi] = useState(sesiAwal)

  // Fungsi bank soal
  const tambahSoal = (baru) =>
    setSoal((lama) => [
      { ...baru, id: Date.now() },
      ...lama,
    ])

  const hapusSoal = (id) =>
    setSoal((lama) => lama.filter((s) => s.id !== id))

  // Fungsi sesi game
  const buatSesi = (baru) =>
    setSesi((lama) => [
      { ...baru, id: Date.now() },
      ...lama,
    ])

  const ubahSesi = (id, data) =>
    setSesi((lama) =>
      lama.map((s) =>
        s.id === id ? { ...s, ...data } : s
      )
    )

  const hapusSesi = (id) =>
    setSesi((lama) => lama.filter((s) => s.id !== id))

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
    setSesi((lama) =>
      lama.map((s) =>
        s.id === id ? { ...s, status } : s
      )
    )

  return (
    <PengaturanProvider>
    <BrowserRouter>
      <Routes>

        <Route
          path="/"
          element={<Navigate to="/guru/dashboard" replace />}
        />

        <Route path="/guru" element={<GuruLayout />}>

          {/* Dashboard */}
          <Route
            path="dashboard"
            element={<Dashboard soal={soal} sesi={sesi} />}
          />

          {/* Bank Soal */}
          <Route
            path="soal"
            element={<BankSoal soal={soal} onHapus={hapusSoal} />}
          />

          <Route
            path="soal/tambah"
            element={<TambahSoal onSimpan={tambahSoal} />}
          />

          {/* Daftar Sesi Game */}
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

          {/* Buat Sesi Game */}
          <Route
            path="sesi/buat"
            element={
              <BuatSesi
                sesi={sesi}
                onBuat={buatSesi}
                onUbah={ubahSesi}
              />
            }
          />

          {/* Kelas & Siswa */}
          <Route
            path="kelas"
            element={<KelasSiswa />}
          />

          {/* Laporan */}
          <Route
            path="laporan"
            element={<Laporan sesi={sesi} />}
          />

          {/* Pengaturan */}
          <Route
            path="pengaturan"
            element={<Pengaturan />}
          />

        </Route>

        <Route
          path="*"
          element={<Navigate to="/guru/dashboard" replace />}
        />

      </Routes>
    </BrowserRouter>
    </PengaturanProvider>
  )
}

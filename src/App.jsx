import { useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import GuruLayout from './layouts/GuruLayout'
import Dashboard from './pages/guru/Dashboard'
import BankSoal from './pages/guru/BankSoal'
import TambahSoal from './pages/guru/TambahSoal'
import BuatSesi from './pages/guru/BuatSesi'
import KelasSiswa from './pages/guru/Kelas & siswa'
import Placeholder from './pages/guru/Placeholder'
import { soalAwal } from './data/dummy'

export default function App() {
  // Data disimpan di state dulu (belum ada backend/database)
  const [soal, setSoal] = useState(soalAwal)
  const [sesi, setSesi] = useState([])

  const tambahSoal = (baru) => setSoal((lama) => [{ ...baru, id: Date.now() }, ...lama])
  const hapusSoal = (id) => setSoal((lama) => lama.filter((s) => s.id !== id))
  const buatSesi = (baru) => setSesi((lama) => [baru, ...lama])

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/guru/dashboard" replace />} />

        <Route path="/guru" element={<GuruLayout />}>
          <Route path="dashboard" element={<Dashboard soal={soal} sesi={sesi} />} />
          <Route path="soal" element={<BankSoal soal={soal} onHapus={hapusSoal} />} />
          <Route path="soal/tambah" element={<TambahSoal onSimpan={tambahSoal} />} />
          <Route path="sesi" element={<BuatSesi sesi={sesi} onBuat={buatSesi} />} />
          <Route path="kelas" element={<KelasSiswa />} />
          <Route path="laporan" element={<Placeholder judul="Laporan" />} />
          <Route path="pengaturan" element={<Placeholder judul="Pengaturan" />} />
        </Route>

        <Route path="*" element={<Navigate to="/guru/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

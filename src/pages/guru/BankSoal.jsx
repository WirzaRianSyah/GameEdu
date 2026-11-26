import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import SoalTable from '../../components/soal/SoalTable'
import { inputClass } from '../../components/ui/FormField'

export default function BankSoal({ soal, onHapus }) {
  const [cari, setCari] = useState('')
  const [level, setLevel] = useState('')
  const pesan = useLocation().state?.pesan

  const hasil = soal.filter(
    (s) => s.teks.toLowerCase().includes(cari.toLowerCase()) && (level === '' || s.level === level),
  )

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <h1 className="text-2xl font-bold">Bank soal</h1>
        <Button to="/guru/soal/tambah">+ Tambah soal</Button>
      </div>

      {pesan && <div role="status" className="mb-4 p-3 rounded-lg bg-emerald-100 text-emerald-800 text-sm">{pesan}</div>}

      <Card>
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <label htmlFor="cari" className="sr-only">Cari soal</label>
          <input
            id="cari"
            type="search"
            placeholder="Cari soal..."
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            className={inputClass()}
          />
          <label htmlFor="filter-level" className="sr-only">Filter level</label>
          <select id="filter-level" value={level} onChange={(e) => setLevel(e.target.value)} className={`${inputClass()} sm:w-48`}>
            <option value="">Semua level</option>
            {['C1', 'C2', 'C3', 'C4', 'C5', 'C6'].map((l) => <option key={l}>{l}</option>)}
          </select>
        </div>
        <p className="text-xs text-slate-500 mb-2" aria-live="polite">{hasil.length} soal ditemukan</p>
        <SoalTable soal={hasil} onHapus={onHapus} />
      </Card>
    </>
  )
}

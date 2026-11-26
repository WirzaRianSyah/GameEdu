import { useState } from 'react'
import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import FormField, { inputClass } from '../../components/ui/FormField'
import { modeGame, daftarKelas } from '../../data/dummy'

const kosong = { nama: '', kelas: '', mode: 'Speed Clash', perangkat: 'Smartboard', jumlahSoal: 10 }

export default function BuatSesi({ sesi, onBuat }) {
  const [form, setForm] = useState(kosong)
  const [error, setError] = useState({})
  const [pesan, setPesan] = useState('')

  const ubah = (e) => {
    const { name, value } = e.target
    setForm((f) => ({ ...f, [name]: name === 'jumlahSoal' ? Number(value) : value }))
  }

  const submit = (e) => {
    e.preventDefault()
    const err = {}
    if (!form.nama.trim()) err.nama = 'Nama sesi wajib diisi'
    if (!form.kelas) err.kelas = 'Pilih kelas'
    if (form.jumlahSoal < 1 || form.jumlahSoal > 50) err.jumlahSoal = 'Jumlah soal 1 sampai 50'
    setError(err)
    if (Object.keys(err).length) {
      document.getElementById(Object.keys(err)[0])?.focus()
      return
    }
    // Kode join acak 6 karakter untuk siswa
    const kode = Math.random().toString(36).slice(2, 8).toUpperCase()
    onBuat({ ...form, kode })
    setPesan(`Sesi "${form.nama}" dibuat. Kode join: ${kode}`)
    setForm(kosong)
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <form onSubmit={submit} noValidate className="lg:col-span-2 space-y-4">
        <h1 className="text-2xl font-bold">Buat sesi game</h1>
        {pesan && <div role="status" className="p-3 rounded-lg bg-emerald-100 text-emerald-800 text-sm">{pesan}</div>}

        <Card>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField id="nama" label="Nama sesi *" error={error.nama}>
              <input id="nama" name="nama" value={form.nama} onChange={ubah} placeholder="Kuis Bangun Datar"
                className={inputClass(error.nama)} aria-invalid={!!error.nama} />
            </FormField>
            <FormField id="kelas" label="Kelas *" error={error.kelas}>
              <select id="kelas" name="kelas" value={form.kelas} onChange={ubah} className={inputClass(error.kelas)} aria-invalid={!!error.kelas}>
                <option value="">-- Pilih kelas --</option>
                {daftarKelas.map((k) => <option key={k}>{k}</option>)}
              </select>
            </FormField>
            <FormField id="perangkat" label="Ditampilkan di">
              <select id="perangkat" name="perangkat" value={form.perangkat} onChange={ubah} className={inputClass()}>
                <option>Smartboard</option><option>Mobile siswa</option><option>Smartboard + Mobile</option>
              </select>
            </FormField>
            <FormField id="jumlahSoal" label="Jumlah soal" error={error.jumlahSoal}>
              <input id="jumlahSoal" name="jumlahSoal" type="number" min="1" max="50" value={form.jumlahSoal} onChange={ubah}
                className={inputClass(error.jumlahSoal)} aria-invalid={!!error.jumlahSoal} />
            </FormField>
          </div>

          <fieldset className="mt-4 text-sm">
            <legend className="font-medium text-slate-700 mb-2">Mode game</legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {modeGame.map((g) => (
                <label key={g.kode} className={`flex gap-3 border rounded-xl p-3 cursor-pointer ${
                  form.mode === g.nama ? 'border-indigo-600 bg-indigo-50' : 'border-slate-200'}`}>
                  <input type="radio" name="mode" value={g.nama} checked={form.mode === g.nama} onChange={ubah} className="mt-1 accent-indigo-600" />
                  <span>
                    <b>{g.nama}</b>
                    <span className="block text-xs text-slate-500">{g.ket}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        </Card>

        <div className="flex justify-end"><Button type="submit">Buat sesi</Button></div>
      </form>

      <Card title="Sesi terakhir" className="h-fit">
        {sesi.length === 0 ? (
          <p className="text-sm text-slate-500">Belum ada sesi.</p>
        ) : (
          <ul className="space-y-3 text-sm">
            {sesi.map((s) => (
              <li key={s.kode} className="border-b border-slate-100 pb-2">
                <b>{s.nama}</b> · {s.kelas}
                <div className="text-xs text-slate-500">{s.mode} · {s.perangkat} · Kode <b>{s.kode}</b></div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}

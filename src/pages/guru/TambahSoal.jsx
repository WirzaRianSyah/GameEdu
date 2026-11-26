import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import FormField, { inputClass } from '../../components/ui/FormField'
import { levelBloom, daftarMapel } from '../../data/dummy'

const formKosong = {
  mapel: 'Matematika',
  bab: '',
  tipe: 'Pilihan ganda',
  level: 'C1',
  kesulitan: 'Sedang',
  durasi: 30,
  teks: '',
  opsi: { A: '', B: '', C: '', D: '' },
  kunci: '',
  jawabanIsian: '',
  pembahasan: '',
}

// Cek isian form, kembalikan objek berisi pesan error
function validasi(f) {
  const e = {}
  if (!f.bab.trim()) e.bab = 'Bab wajib diisi'
  if (!f.teks.trim()) e.teks = 'Teks soal wajib diisi'
  else if (f.teks.trim().length < 10) e.teks = 'Teks soal minimal 10 karakter'
  if (f.durasi < 5 || f.durasi > 300) e.durasi = 'Durasi antara 5 sampai 300 detik'

  if (f.tipe === 'Pilihan ganda') {
    const kosong = Object.entries(f.opsi).filter(([, v]) => !v.trim()).map(([k]) => k)
    if (kosong.length) e.opsi = `Opsi ${kosong.join(', ')} belum diisi`
    if (!f.kunci) e.kunci = 'Pilih satu kunci jawaban'
  }
  if (f.tipe === 'Benar / Salah' && !f.kunci) e.kunci = 'Pilih Benar atau Salah'
  if (f.tipe === 'Isian singkat' && !f.jawabanIsian.trim()) e.jawabanIsian = 'Jawaban benar wajib diisi'
  return e
}

export default function TambahSoal({ onSimpan }) {
  const [form, setForm] = useState(formKosong)
  const [error, setError] = useState({})
  const navigate = useNavigate()

  const ubah = (e) => {
    const { name, value } = e.target
    setForm((f) => ({ ...f, [name]: name === 'durasi' ? Number(value) : value }))
  }
  const ubahTipe = (e) => setForm((f) => ({ ...f, tipe: e.target.value, kunci: '' }))
  const ubahOpsi = (huruf, value) => setForm((f) => ({ ...f, opsi: { ...f.opsi, [huruf]: value } }))

  const submit = (e) => {
    e.preventDefault()
    const hasil = validasi(form)
    setError(hasil)
    if (Object.keys(hasil).length > 0) {
      // Fokuskan ke input pertama yang error
      document.getElementById(Object.keys(hasil)[0])?.focus()
      return
    }
    onSimpan({ ...form, teks: form.teks.trim() })
    navigate('/guru/soal', { state: { pesan: 'Soal berhasil disimpan 🎉' } })
  }

  return (
    <div className="max-w-4xl">
      <Link to="/guru/soal" className="text-sm text-indigo-600 hover:underline">← Kembali ke bank soal</Link>
      <h1 className="text-2xl font-bold mt-2 mb-4">Tambah soal</h1>

      <form onSubmit={submit} noValidate className="space-y-4">
        <Card title="Identitas soal">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            <FormField id="mapel" label="Mapel">
              <select id="mapel" name="mapel" value={form.mapel} onChange={ubah} className={inputClass()}>
                {daftarMapel.map((m) => <option key={m}>{m}</option>)}
              </select>
            </FormField>

            <FormField id="bab" label="Bab *" error={error.bab}>
              <input id="bab" name="bab" value={form.bab} onChange={ubah} placeholder="Bab 1 · Bangun Datar"
                className={inputClass(error.bab)} aria-invalid={!!error.bab} aria-describedby={error.bab ? 'bab-error' : undefined} />
            </FormField>

            <FormField id="tipe" label="Tipe soal">
              <select id="tipe" name="tipe" value={form.tipe} onChange={ubahTipe} className={inputClass()}>
                <option>Pilihan ganda</option>
                <option>Benar / Salah</option>
                <option>Isian singkat</option>
              </select>
            </FormField>

            <FormField id="level" label="Level Bloom">
              <select id="level" name="level" value={form.level} onChange={ubah} className={inputClass()}>
                {levelBloom.map((l) => <option key={l} value={l.slice(0, 2)}>{l}</option>)}
              </select>
            </FormField>

            <FormField id="kesulitan" label="Kesulitan">
              <select id="kesulitan" name="kesulitan" value={form.kesulitan} onChange={ubah} className={inputClass()}>
                <option>Mudah</option><option>Sedang</option><option>Sulit</option>
              </select>
            </FormField>

            <FormField id="durasi" label="Durasi (detik)" error={error.durasi} hint="5 – 300 detik">
              <input id="durasi" name="durasi" type="number" min="5" max="300" value={form.durasi} onChange={ubah}
                className={inputClass(error.durasi)} aria-invalid={!!error.durasi} />
            </FormField>
          </div>
        </Card>

        <Card title="Isi soal">
          <div className="space-y-4">
            <FormField id="teks" label="Teks soal *" error={error.teks}>
              <textarea id="teks" name="teks" rows="3" value={form.teks} onChange={ubah}
                placeholder="Berapa jumlah sisi pada segitiga?"
                className={inputClass(error.teks)} aria-invalid={!!error.teks} aria-describedby={error.teks ? 'teks-error' : undefined} />
            </FormField>

            {/* Bagian jawaban berubah sesuai tipe soal */}
            {form.tipe === 'Pilihan ganda' && (
              <fieldset className="text-sm">
                <legend className="font-medium text-slate-700 mb-2">Opsi jawaban — pilih satu sebagai kunci *</legend>
                {Object.keys(form.opsi).map((huruf) => (
                  <div key={huruf} className="flex items-center gap-3 mb-2">
                    <input type="radio" id={`kunci-${huruf}`} name="kunci" value={huruf} checked={form.kunci === huruf}
                      onChange={ubah} className="w-4 h-4 accent-indigo-600" aria-label={`Jadikan ${huruf} kunci jawaban`} />
                    <span className={`w-8 h-8 shrink-0 rounded grid place-items-center font-semibold ${
                      form.kunci === huruf ? 'bg-indigo-600 text-white' : 'bg-slate-100'}`} aria-hidden="true">{huruf}</span>
                    <input id={huruf === 'A' ? 'opsi' : undefined} value={form.opsi[huruf]} onChange={(e) => ubahOpsi(huruf, e.target.value)}
                      aria-label={`Opsi ${huruf}`} className={inputClass(error.opsi && !form.opsi[huruf].trim())} />
                  </div>
                ))}
                {error.opsi && <p role="alert" className="text-xs text-red-600">{error.opsi}</p>}
                {error.kunci && <p id="kunci" tabIndex={-1} role="alert" className="text-xs text-red-600">{error.kunci}</p>}
              </fieldset>
            )}

            {form.tipe === 'Benar / Salah' && (
              <fieldset className="text-sm">
                <legend className="font-medium text-slate-700 mb-2">Jawaban benar *</legend>
                <div className="flex gap-3">
                  {['Benar', 'Salah'].map((v) => (
                    <label key={v} className={`flex items-center gap-2 border rounded-lg px-4 py-2 cursor-pointer ${
                      form.kunci === v ? 'border-indigo-600 bg-indigo-50' : 'border-slate-300'}`}>
                      <input type="radio" name="kunci" value={v} checked={form.kunci === v} onChange={ubah} className="accent-indigo-600" />
                      {v}
                    </label>
                  ))}
                </div>
                {error.kunci && <p id="kunci" tabIndex={-1} role="alert" className="mt-1 text-xs text-red-600">{error.kunci}</p>}
              </fieldset>
            )}

            {form.tipe === 'Isian singkat' && (
              <FormField id="jawabanIsian" label="Jawaban benar *" error={error.jawabanIsian}>
                <input id="jawabanIsian" name="jawabanIsian" value={form.jawabanIsian} onChange={ubah}
                  className={inputClass(error.jawabanIsian)} aria-invalid={!!error.jawabanIsian} />
              </FormField>
            )}

            <FormField id="pembahasan" label="Pembahasan (tampil setelah jawaban dikunci)">
              <textarea id="pembahasan" name="pembahasan" rows="2" value={form.pembahasan} onChange={ubah} className={inputClass()} />
            </FormField>
          </div>
        </Card>

        <div className="flex flex-col-reverse sm:flex-row justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => { setForm(formKosong); setError({}) }}>Reset</Button>
          <Button type="submit">Simpan soal</Button>
        </div>
      </form>
    </div>
  )
}

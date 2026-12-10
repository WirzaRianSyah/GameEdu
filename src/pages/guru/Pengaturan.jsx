import { useEffect, useState } from 'react'
import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import FormField, { inputClass } from '../../components/ui/FormField'
import { daftarMapel } from '../../data/dummy'
import { usePengaturan, pengaturanDefault } from '../../context/PengaturanContext'

const MODE = ['Speed Clash', 'Territory Grid']

// Cek isian form, kembalikan objek berisi pesan error
function validasi(f) {
  const e = {}
  if (!f.namaGuru.trim()) e.namaGuru = 'Nama wajib diisi'
  else if (f.namaGuru.trim().length < 3) e.namaGuru = 'Nama minimal 3 karakter'
  if (!f.sekolah.trim()) e.sekolah = 'Nama sekolah wajib diisi'
  if (f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) e.email = 'Format email tidak valid'
  const durasi = Number(f.durasiDefault)
  if (!durasi || durasi < 5 || durasi > 300) e.durasiDefault = 'Durasi antara 5 sampai 300 detik'
  const kkm = Number(f.kkm)
  if (f.kkm === '' || kkm < 0 || kkm > 100) e.kkm = 'KKM antara 0 sampai 100'
  return e
}

// Saklar on/off yang aksesibel (role="switch")
function Saklar({ id, label, ket, checked, onChange }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3 border-b border-slate-100 last:border-0">
      <div>
        <label htmlFor={id} className="font-medium text-slate-800 cursor-pointer">{label}</label>
        <p className="text-xs text-slate-500">{ket}</p>
      </div>
      <button
        id={id} type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
        className={`relative shrink-0 w-11 h-6 rounded-full transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 ${checked ? 'bg-indigo-600' : 'bg-slate-300'}`}
      >
        <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : ''}`} />
      </button>
    </div>
  )
}

export default function Pengaturan() {
  const { pengaturan, simpan, reset } = usePengaturan()
  const [form, setForm] = useState(pengaturan)
  const [error, setError] = useState({})
  const [toast, setToast] = useState('')

  // Toast hilang sendiri setelah 2,5 detik
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 2500)
    return () => clearTimeout(t)
  }, [toast])

  const berubah = JSON.stringify(form) !== JSON.stringify(pengaturan)
  const ubah = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }))
  const set = (name) => (value) => setForm((f) => ({ ...f, [name]: value }))

  const kirim = (e) => {
    e.preventDefault()
    const err = validasi(form)
    setError(err)
    if (Object.keys(err).length) {
      setToast('⚠️ Periksa lagi isian yang ditandai merah')
      return
    }
    const bersih = { ...form, namaGuru: form.namaGuru.trim(), sekolah: form.sekolah.trim(), durasiDefault: Number(form.durasiDefault), kkm: Number(form.kkm) }
    simpan(bersih)
    setForm(bersih)
    setToast('✅ Pengaturan tersimpan')
  }

  const kembalikan = () => {
    if (!window.confirm('Kembalikan semua pengaturan ke bawaan?')) return
    reset()
    setForm(pengaturanDefault)
    setError({})
    setToast('↩️ Pengaturan dikembalikan ke bawaan')
  }

  const inisial = form.namaGuru.trim().split(/\s+/).map((k) => k[0]).join('').slice(0, 2).toUpperCase() || 'GR'
  const attr = (name) => ({ id: name, name, value: form[name], onChange: ubah, className: inputClass(error[name]), 'aria-invalid': !!error[name], 'aria-describedby': error[name] ? `${name}-error` : undefined })

  return (
    <form onSubmit={kirim} noValidate className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Pengaturan</h1>
          <p className="text-sm text-slate-500">Atur profil dan perilaku bawaan GameEdu. Tersimpan otomatis di browser ini.</p>
        </div>
        {berubah && <span className="text-xs font-semibold text-amber-700 bg-amber-100 px-2 py-1 rounded">● Ada perubahan belum disimpan</span>}
      </div>

      {/* Profil */}
      <Card title="👤 Profil guru">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-16 h-16 rounded-full bg-emerald-400 grid place-items-center text-xl font-bold" aria-hidden="true">{inisial}</div>
          <div className="text-sm">
            <div className="font-semibold">{form.namaGuru || 'Nama guru'}</div>
            <div className="text-slate-500">{form.mapel} · {form.sekolah || 'Nama sekolah'}</div>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField id="namaGuru" label="Nama lengkap *" error={error.namaGuru}>
            <input {...attr('namaGuru')} placeholder="Bu Ratna Dewi, S.Pd." />
          </FormField>
          <FormField id="mapel" label="Mata pelajaran utama">
            <select {...attr('mapel')}>
              {[...new Set([...daftarMapel, 'Fisika', 'Kimia', 'Biologi'])].map((m) => <option key={m}>{m}</option>)}
            </select>
          </FormField>
          <FormField id="sekolah" label="Sekolah *" error={error.sekolah}>
            <input {...attr('sekolah')} placeholder="SMA Negeri 1 …" />
          </FormField>
          <FormField id="email" label="Email" error={error.email} hint="Opsional, untuk menerima ringkasan laporan">
            <input {...attr('email')} type="email" placeholder="guru@sekolah.sch.id" />
          </FormField>
        </div>
      </Card>

      {/* Preferensi game */}
      <Card title="🎮 Preferensi sesi game">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-2">
          <FormField id="modeDefault" label="Mode bawaan">
            <select {...attr('modeDefault')}>{MODE.map((m) => <option key={m}>{m}</option>)}</select>
          </FormField>
          <FormField id="durasiDefault" label="Durasi per soal (detik)" error={error.durasiDefault}>
            <input {...attr('durasiDefault')} type="number" min={5} max={300} />
          </FormField>
          <FormField id="kkm" label="KKM (batas tuntas)" error={error.kkm} hint="Dipakai di halaman Laporan">
            <input {...attr('kkm')} type="number" min={0} max={100} />
          </FormField>
        </div>
        <Saklar id="tampilkanPeringkat" label="Tampilkan papan peringkat" ket="Peringkat siswa muncul di smartboard setelah tiap soal." checked={form.tampilkanPeringkat} onChange={set('tampilkanPeringkat')} />
        <Saklar id="efekSuara" label="Efek suara" ket="Bunyi hitung mundur dan buzzer saat sesi berlangsung." checked={form.efekSuara} onChange={set('efekSuara')} />
      </Card>

      {/* Notifikasi */}
      <Card title="🔔 Notifikasi di Beranda">
        <Saklar id="notifSesi" label="Sesi game" ket="Sesi yang sedang berlangsung dan jadwal terdekat." checked={form.notifSesi} onChange={set('notifSesi')} />
        <Saklar id="notifSiswa" label="Siswa belum login" ket="Pengingat siswa yang belum pernah masuk aplikasi." checked={form.notifSiswa} onChange={set('notifSiswa')} />
        <Saklar id="notifSoal" label="Bank soal" ket="Saran menambah soal HOTS (C4–C6)." checked={form.notifSoal} onChange={set('notifSoal')} />
      </Card>

      {/* Aksi */}
      <div className="flex flex-wrap justify-between gap-3 sticky bottom-0 bg-slate-100/90 backdrop-blur py-3">
        <Button type="button" variant="outline" onClick={kembalikan}
          disabled={JSON.stringify(pengaturan) === JSON.stringify(pengaturanDefault)}>
          Kembalikan ke bawaan
        </Button>
        <div className="flex gap-2">
          <Button type="button" variant="outline" disabled={!berubah} onClick={() => { setForm(pengaturan); setError({}) }}>Batal</Button>
          <Button type="submit" disabled={!berubah}>Simpan perubahan</Button>
        </div>
      </div>

      {toast && (
        <div role="status" className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white text-sm px-4 py-3 rounded-xl shadow-lg">
          {toast}
        </div>
      )}
    </form>
  )
}

import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { daftarKelas } from '../../data/dummy'

const BAB = [
  'Bab 1 · Eksponen dan logaritma',
  'Bab 2 · Fungsi',
  'Bab 3 · Barisan dan deret',
  'Bab 4 · Trigonometri',
]

const TEMPLATE = [
  { nama: 'Speed Clash', badge: 'MVP', aktif: true,
    ket: 'Tercepat menjawab benar dapat poin terbanyak. Buzzer di HP siswa.', meta: 'C1–C2 · individu' },
  { nama: 'Territory Grid', badge: 'Bonus', aktif: true,
    ket: 'Tim merebut petak papan di smartboard. Petak sulit bernilai lebih tinggi.', meta: 'C2–C3 · tim' },
  { nama: 'Coin Wager', badge: 'Semester depan', aktif: false,
    ket: 'Siswa mempertaruhkan koin sesuai keyakinan sebelum jawaban dibuka.', meta: 'C4–C5 · metakognisi' },
]

const MODE_MAIN = [
  { nama: 'Latihan', ket: 'semua siswa main sampai akhir' },
  { nama: 'Arena', ket: 'eliminasi + revival' },
]

// Data lama memakai nama "Rebut Sawah" untuk template yang sekarang bernama Territory Grid
const normalisasiTemplate = (t) => (t === 'Rebut Sawah' ? 'Territory Grid' : t || 'Speed Clash')

export default function BuatSesi({ sesi, onBuat, onUbah }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const editId = Number(params.get('edit')) || null
  const sesiEdit = editId ? sesi.find((s) => s.id === editId) : null

  const [form, setForm] = useState({
    kelas: sesiEdit?.kelas ?? daftarKelas[0],
    bab: sesiEdit?.ket ?? BAB[2],
    jumlahSoal: sesiEdit?.jumlahSoal ?? 10,
    template: normalisasiTemplate(sesiEdit?.mode),
    modeMain: sesiEdit?.modePermainan ?? 'Latihan',
  })
  const [error, setError] = useState('')

  const set = (name, value) => setForm((f) => ({ ...f, [name]: value }))
  const nomorBab = form.bab.split(' · ')[0]

  const simpan = (mulai) => {
    if (form.jumlahSoal < 1 || form.jumlahSoal > 50) {
      setError('Jumlah soal harus 1 sampai 50')
      document.getElementById('jumlahSoal')?.focus()
      return
    }
    setError('')

    const data = {
      kelas: form.kelas,
      ket: form.bab,
      jumlahSoal: form.jumlahSoal,
      mode: form.template,          // dipakai tabel sebagai "Template"
      modePermainan: form.modeMain, // Latihan / Arena
      perangkat: 'Smartboard',
    }

    if (sesiEdit) {
      onUbah(sesiEdit.id, { ...data, status: mulai ? 'berlangsung' : sesiEdit.status })
    } else {
      onBuat({
        ...data,
        nama: `${form.template} ${nomorBab}`,
        jadwal: '',
        status: mulai ? 'berlangsung' : 'draft',
        kode: Math.random().toString(36).slice(2, 8).toUpperCase(),
      })
    }
    // TODO: jika mulai === true, arahkan ke halaman smartboard bila sudah dibuat
    navigate('/guru/sesi')
  }

  // ID di URL tidak ditemukan (mis. sesi sudah dihapus)
  if (editId && !sesiEdit) {
    return (
      <div className="space-y-3">
        <h1 className="text-2xl font-bold">Sesi tidak ditemukan</h1>
        <p className="text-sm text-slate-600">Sesi yang ingin diedit mungkin sudah dihapus.</p>
        <Link to="/guru/sesi" className="inline-block text-indigo-600 font-semibold underline">
          Kembali ke daftar sesi
        </Link>
      </div>
    )
  }

  const kartu = 'bg-white rounded-2xl border border-slate-200 p-5'
  const label = 'block text-xs font-medium text-slate-600 mb-1.5'
  const input =
    'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm ' +
    'focus:outline-none focus:ring-2 focus:ring-indigo-500'

  return (
    <div className="max-w-4xl space-y-5">
      <Link to="/guru/sesi" className="text-sm text-indigo-700 hover:underline">
        ← Kembali ke sesi game
      </Link>
      <h1 className="text-3xl font-bold text-slate-900">
        {sesiEdit ? 'Edit sesi game' : 'Buat sesi game'}
      </h1>

      {/* 1. Pilih materi */}
      <section className={kartu}>
        <h2 className="font-semibold mb-3">1 · Pilih materi</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="kelas" className={label}>Kelas</label>
            <select id="kelas" value={form.kelas} onChange={(e) => set('kelas', e.target.value)} className={input}>
              {daftarKelas.map((k) => <option key={k}>{k}</option>)}
              {!daftarKelas.includes(form.kelas) && <option>{form.kelas}</option>}
            </select>
          </div>
          <div>
            <label htmlFor="bab" className={label}>Bab</label>
            <select id="bab" value={form.bab} onChange={(e) => set('bab', e.target.value)} className={input}>
              {BAB.map((b) => <option key={b}>{b}</option>)}
              {!BAB.includes(form.bab) && <option>{form.bab}</option>}
            </select>
          </div>
          <div>
            <label htmlFor="jumlahSoal" className={label}>Jumlah soal</label>
            <input
              id="jumlahSoal" type="number" min="1" max="50" value={form.jumlahSoal}
              onChange={(e) => set('jumlahSoal', Number(e.target.value))}
              aria-invalid={!!error}
              className={`${input} ${error ? 'border-red-400' : ''}`}
            />
            {error && <p role="alert" className="text-xs text-red-600 mt-1">{error}</p>}
          </div>
        </div>
      </section>

      {/* 2. Pilih template game */}
      <section className={kartu}>
        <h2 className="font-semibold mb-3">2 · Pilih template game</h2>
        <div role="radiogroup" aria-label="Template game" className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {TEMPLATE.map((t) => {
            const dipilih = form.template === t.nama
            return (
              <label
                key={t.nama}
                className={`relative rounded-2xl border p-4 min-h-[140px] focus-within:ring-2 focus-within:ring-indigo-500 ${
                  !t.aktif
                    ? 'border-slate-200 opacity-60 cursor-not-allowed'
                    : dipilih
                    ? 'border-indigo-600 ring-2 ring-indigo-200 cursor-pointer'
                    : 'border-slate-200 hover:border-slate-300 cursor-pointer'
                }`}
              >
                <input
                  type="radio" name="template" value={t.nama} className="sr-only"
                  checked={dipilih} disabled={!t.aktif}
                  onChange={() => set('template', t.nama)}
                />
                <div className="flex items-start justify-between gap-2">
                  <b className="text-base">{t.nama}</b>
                  <span className="px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-800 text-[11px] font-medium whitespace-nowrap">
                    {t.badge}
                  </span>
                </div>
                <p className="text-sm text-slate-600 mt-2 leading-snug">{t.ket}</p>
                <p className="text-xs font-medium text-indigo-900 mt-3">{t.meta}</p>
              </label>
            )
          })}
        </div>
      </section>

      {/* 3. Mode permainan */}
      <section className={kartu}>
        <h2 className="font-semibold mb-3">3 · Mode permainan</h2>
        <div role="radiogroup" aria-label="Mode permainan" className="flex flex-wrap gap-3">
          {MODE_MAIN.map((m) => {
            const dipilih = form.modeMain === m.nama
            return (
              <label
                key={m.nama}
                className={`px-5 py-3 rounded-xl text-sm cursor-pointer border focus-within:ring-2 focus-within:ring-indigo-500 ${
                  dipilih
                    ? 'bg-indigo-700 border-indigo-700 text-white font-semibold'
                    : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio" name="modeMain" value={m.nama} className="sr-only"
                  checked={dipilih} onChange={() => set('modeMain', m.nama)}
                />
                {m.nama} · {m.ket}
              </label>
            )
          })}
        </div>
      </section>

      {/* Bar ringkasan */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-slate-900 text-white px-6 py-5">
        <p className="text-sm">
          Siap: <b>{form.template} · mode {form.modeMain} · {form.jumlahSoal} soal {nomorBab}</b>
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button" onClick={() => simpan(false)}
            className="px-5 py-3 rounded-xl border border-slate-600 text-sm hover:bg-slate-800"
          >
            {sesiEdit ? 'Simpan perubahan' : 'Simpan sebagai draf'}
          </button>
          <button
            type="button" onClick={() => simpan(true)}
            className="px-5 py-3 rounded-xl bg-orange-500 text-slate-900 text-sm font-semibold hover:bg-orange-400"
          >
            Tampilkan di smartboard
          </button>
        </div>
      </div>
    </div>
  )
}
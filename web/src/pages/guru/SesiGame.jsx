import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

const TABS = [
  { key: 'semua', label: 'Semua' },
  { key: 'berlangsung', label: 'Berlangsung' },
  { key: 'terjadwal', label: 'Terjadwal' },
  { key: 'selesai', label: 'Selesai' },
  { key: 'draft', label: 'Draft' },
]

const STATUS = {
  berlangsung: { label: 'Berlangsung', pill: 'bg-teal-100 text-teal-800', aksi: 'Buka di smartboard', aksiClass: 'bg-teal-500 text-white hover:bg-teal-600' },
  terjadwal: { label: 'Terjadwal', pill: 'bg-indigo-100 text-indigo-700', aksi: 'Mulai sekarang', aksiClass: 'bg-indigo-100 text-indigo-700 hover:bg-indigo-200' },
  selesai: { label: 'Selesai', pill: 'bg-slate-100 text-slate-500', aksi: 'Lihat laporan', aksiClass: 'bg-indigo-100 text-indigo-700 hover:bg-indigo-200' },
  draft: { label: 'Draf', pill: 'bg-orange-100 text-orange-700', aksi: 'Lanjutkan', aksiClass: 'bg-indigo-100 text-indigo-700 hover:bg-indigo-200' },
}

const TONE = {
  teal: 'bg-teal-100 text-teal-800',
  blue: 'bg-indigo-100 text-indigo-700',
  orange: 'bg-orange-100 text-orange-600',
}

// Jadwal dari form berformat "2026-12-04T10:15"; data dummy berupa teks biasa
const formatJadwal = (j) => {
  if (!j) return 'Belum dijadwalkan'
  if (/^\d{4}-\d{2}-\d{2}T/.test(j)) {
    return new Date(j).toLocaleString('id-ID', {
      weekday: 'long', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
    })
  }
  return j
}

function StatCard({ angka, judul, ket, tone }) {
  return (
    <div className="flex items-center gap-4 bg-white rounded-3xl px-5 py-5">
      <span className={`w-14 h-14 rounded-2xl grid place-items-center text-2xl font-medium ${TONE[tone]}`}>
        {angka}
      </span>
      <div>
        <b className="block font-medium">{judul}</b>
        <span className="text-xs text-slate-500">{ket}</span>
      </div>
    </div>
  )
}

export default function SesiGame({ sesi, onHapus, onDuplikat, onUbahStatus }) {
  const navigate = useNavigate()
  const [tab, setTab] = useState('semua')

  const hitung = (k) => (k === 'semua' ? sesi.length : sesi.filter((s) => s.status === k).length)
  const tampil = useMemo(
    () => (tab === 'semua' ? sesi : sesi.filter((s) => s.status === tab)),
    [sesi, tab]
  )

  const hapus = (s) => window.confirm(`Hapus "${s.nama}"?`) && onHapus(s.id)

  const aksiUtama = (s) => {
    if (s.status === 'terjadwal') onUbahStatus(s.id, 'berlangsung')
    else if (s.status === 'draft') navigate(`/guru/sesi/buat?edit=${s.id}`)
    else if (s.status === 'selesai') navigate('/guru/laporan')
    else alert(`Halaman smartboard belum dibuat. Kode join: ${s.kode}`) // TODO: arahkan ke rute smartboard
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-medium">Sesi game</h1>
          <p className="text-sm text-slate-500 mt-1">
            Sesi = kuis + template game + kelas + jadwal. Buka sesi di smartboard saat pelajaran dimulai.
          </p>
        </div>
        <Link
          to="/guru/sesi/buat"
          className="px-5 py-3 rounded-2xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700
                     focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
        >
          + Buat sesi
        </Link>
      </header>

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard angka={hitung('berlangsung')} judul="Berlangsung" ket="Sedang dimainkan" tone="teal" />
        <StatCard angka={hitung('terjadwal')} judul="Terjadwal" ket="Minggu ini" tone="blue" />
        <StatCard angka={hitung('draft')} judul="Draf" ket="Belum lengkap" tone="orange" />
      </section>

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-4 py-2 rounded-full text-xs border ${
              tab === t.key
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-800 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {t.label} ({hitung(t.key)})
          </button>
        ))}
      </div>

      <div className="bg-white rounded-3xl overflow-x-auto">
        <table className="w-full min-w-[900px] text-sm">
          <thead>
            <tr className="text-left text-xs text-slate-500 border-b border-slate-100">
              <th className="font-normal px-4 py-4">Sesi</th>
              <th className="font-normal px-3 py-4">Template</th>
              <th className="font-normal px-3 py-4">Kelas</th>
              <th className="font-normal px-3 py-4">Jadwal</th>
              <th className="font-normal px-3 py-4">Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {tampil.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                  Belum ada sesi di tab ini.
                </td>
              </tr>
            )}
            {tampil.map((s) => {
              const st = STATUS[s.status] ?? STATUS.draft
              return (
                <tr key={s.id} className="border-b border-slate-100 last:border-0">
                  <td className="px-4 py-4 max-w-[200px]">
                    <b className="block font-semibold">{s.nama}</b>
                    <span className="text-[11px] text-slate-500 leading-snug block mt-1">
                      {[s.ket, `mode ${s.modePermainan ?? 'Latihan'}`, `${s.jumlahSoal} soal`].filter(Boolean).join(' · ')}
                    </span>
                  </td>
                  <td className="px-3 py-4">
                    <span
                      className={`inline-block px-3 py-1 rounded-full text-[11px] font-medium whitespace-nowrap ${
                        s.mode === 'Speed Clash' ? 'bg-orange-100 text-orange-800' : 'bg-lime-100 text-lime-800'
                      }`}
                    >
                      {s.mode}
                    </span>
                  </td>
                  <td className="px-3 py-4">{s.kelas}</td>
                  <td className="px-3 py-4">{formatJadwal(s.jadwal)}</td>
                  <td className="px-3 py-4">
                    <span className={`inline-block px-3 py-1 rounded-full text-[11px] font-medium ${st.pill}`}>
                      {st.label}
                    </span>
                  </td>
                  <td className="px-3 py-4">
                    <div className="flex justify-end gap-1.5">
                      <button onClick={() => aksiUtama(s)} className={`px-3.5 py-2 rounded-xl text-xs whitespace-nowrap ${st.aksiClass}`}>
                        {st.aksi}
                      </button>
                      <button
                        onClick={() => navigate(`/guru/sesi/buat?edit=${s.id}`)}
                        className="px-3.5 py-2 rounded-xl text-xs border border-slate-200 hover:bg-slate-50"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => onDuplikat(s)}
                        className="px-3.5 py-2 rounded-xl text-xs border border-slate-200 hover:bg-slate-50"
                      >
                        Duplikat
                      </button>
                      <button
                        onClick={() => hapus(s)}
                        className="px-3.5 py-2 rounded-xl text-xs border border-red-200 text-red-600 hover:bg-red-50"
                      >
                        Hapus
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
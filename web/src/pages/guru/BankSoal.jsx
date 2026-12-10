import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import { inputClass } from '../../components/ui/FormField'

const DEFAULT_KUIS = [
  {
    id: 'kuis-b3',
    kode: 'B3',
    judul: 'Bab 3 · Barisan dan deret',
    mapel: 'Matematika',
    kelas: 'Kelas XI',
    status: 'Siap',
  },
  {
    id: 'kuis-b2',
    kode: 'B2',
    judul: 'Bab 2 · Fungsi',
    mapel: 'Matematika',
    kelas: 'Kelas X',
    status: 'Siap',
  },
  {
    id: 'kuis-b1',
    kode: 'B1',
    judul: 'Bab 1 · Eksponen dan logaritma',
    mapel: 'Matematika',
    kelas: 'Kelas X',
    status: 'Draf',
  },
  {
    id: 'kuis-bio',
    kode: 'BIO',
    judul: 'Sistem gerak manusia',
    mapel: 'Biologi',
    kelas: 'Kelas XI',
    status: 'Siap',
  },
  {
    id: 'kuis-sej',
    kode: 'SEJ',
    judul: 'Pergerakan nasional',
    mapel: 'Sejarah',
    kelas: 'Kelas XI',
    status: 'Draf',
  },
]

function hitungProporsiBloom(daftarSoal) {
  const total = daftarSoal.length
  if (!total) return { rendah: 34, sedang: 33, tinggi: 33 }

  let rendah = 0
  let sedang = 0
  let tinggi = 0

  daftarSoal.forEach((s) => {
    const lvl = (s.level || s.bloom || '').toUpperCase()
    if (lvl.startsWith('C1') || lvl.startsWith('C2')) rendah += 1
    else if (lvl.startsWith('C3')) sedang += 1
    else if (lvl.startsWith('C4') || lvl.startsWith('C5') || lvl.startsWith('C6')) tinggi += 1
    else sedang += 1
  })

  return {
    rendah: Math.round((rendah / total) * 100),
    sedang: Math.round((sedang / total) * 100),
    tinggi: Math.round((tinggi / total) * 100),
  }
}

export default function BankSoal({ soal = [], onHapus }) {
  const navigate = useNavigate()
  const pesan = useLocation().state?.pesan

  const [daftarKuis, setDaftarKuis] = useState(DEFAULT_KUIS)
  const [cari, setCari] = useState('')
  const [mapelAktif, setMapelAktif] = useState('Semua')
  const [kuisTerpilihId, setKuisTerpilihId] = useState(DEFAULT_KUIS[0].id)
  const [modalKuisTerbuka, setModalKuisTerbuka] = useState(false)
  const [formKuis, setFormKuis] = useState({
    judul: '',
    mapel: 'Matematika',
    kelas: 'Kelas XI',
    status: 'Draf',
  })

  // Kelompokkan soal ke kuis yang cocok (berdasarkan kuisId/bab, atau masuk ke kuis pertama jika belum ada)
  const soalPerKuis = useMemo(() => {
    const map = {}
    daftarKuis.forEach((k) => {
      map[k.id] = []
    })

    soal.forEach((s) => {
      const cocok = daftarKuis.find(
        (k) =>
          (s.kuisId && s.kuisId === k.id) ||
          (s.bab && k.judul.toLowerCase().includes(s.bab.toLowerCase()))
      )
      const targetId = cocok ? cocok.id : daftarKuis[0]?.id
      if (targetId && map[targetId]) {
        map[targetId].push(s)
      }
    })

    return map
  }, [soal, daftarKuis])

  const daftarMapel = useMemo(() => {
    const unik = Array.from(new Set(daftarKuis.map((k) => k.mapel)))
    return ['Semua', ...unik]
  }, [daftarKuis])

  const kuisTersaring = useMemo(() => {
    return daftarKuis.filter((k) => {
      const cocokCari =
        k.judul.toLowerCase().includes(cari.toLowerCase()) ||
        k.mapel.toLowerCase().includes(cari.toLowerCase())
      const cocokMapel = mapelAktif === 'Semua' || k.mapel === mapelAktif
      return cocokCari && cocokMapel
    })
  }, [daftarKuis, cari, mapelAktif])

  useEffect(() => {
    if (kuisTersaring.length > 0 && !kuisTersaring.some((k) => k.id === kuisTerpilihId)) {
      setKuisTerpilihId(kuisTersaring[0].id)
    }
  }, [kuisTersaring, kuisTerpilihId])

  const kuisAktif =
    daftarKuis.find((k) => k.id === kuisTerpilihId) || kuisTersaring[0] || daftarKuis[0]

  const soalKuisAktif = kuisAktif ? soalPerKuis[kuisAktif.id] || [] : []

  const handleTambahKuis = (e) => {
    e.preventDefault()
    if (!formKuis.judul.trim()) return

    const kodeSingkat = formKuis.judul
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((kata) => kata[0])
      .join('')
      .toUpperCase() || 'KS'

    const baru = {
      id: `kuis-${Date.now()}`,
      kode: kodeSingkat,
      judul: formKuis.judul.trim(),
      mapel: formKuis.mapel,
      kelas: formKuis.kelas,
      status: formKuis.status,
    }

    setDaftarKuis((prev) => [baru, ...prev])
    setKuisTerpilihId(baru.id)
    setFormKuis({ judul: '', mapel: 'Matematika', kelas: 'Kelas XI', status: 'Draf' })
    setModalKuisTerbuka(false)
  }

  const handleHapusKuis = (id) => {
    if (daftarKuis.length <= 1) return
    const sisa = daftarKuis.filter((k) => k.id !== id)
    setDaftarKuis(sisa)
    if (kuisTerpilihId === id) {
      setKuisTerpilihId(sisa[0].id)
    }
  }

  return (
    <div className="space-y-5">
      {/* Header Atas */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Bank soal</h1>
          <p className="text-sm text-slate-500">
            Kuis adalah kumpulan soal per bab. Satu kuis bisa dipakai di banyak sesi game.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button to="/guru/soal/tambah" variant="secondary">
            + Tambah soal
          </Button>
          <button
            type="button"
            onClick={() => setModalKuisTerbuka(true)}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition cursor-pointer"
          >
            + Kuis baru
          </button>
        </div>
      </div>

      {pesan && (
        <div role="status" className="p-3 rounded-lg bg-emerald-100 text-emerald-800 text-sm">
          {pesan}
        </div>
      )}

      {/* Filter Cari + Chip Mapel */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="w-full md:w-72">
          <label htmlFor="cari-kuis" className="sr-only">
            Cari kuis atau bab
          </label>
          <input
            id="cari-kuis"
            type="search"
            placeholder="Cari kuis atau bab..."
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            className={inputClass()}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {daftarMapel.map((mapel) => {
            const aktif = mapelAktif === mapel
            return (
              <button
                key={mapel}
                type="button"
                onClick={() => setMapelAktif(mapel)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                  aktif
                    ? 'bg-slate-900 text-white'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                {mapel}
              </button>
            )
          })}
        </div>
      </div>

      {/* Grid Kartu Kuis */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {kuisTersaring.map((kuis) => {
          const itemSoal = soalPerKuis[kuis.id] || []
          const proporsi = hitungProporsiBloom(itemSoal)
          const terpilih = kuisAktif?.id === kuis.id

          return (
            <div
              key={kuis.id}
              className={`bg-white rounded-2xl p-4 border transition flex flex-col justify-between gap-4 ${
                terpilih
                  ? 'border-blue-600 ring-2 ring-blue-100'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 font-bold text-xs flex items-center justify-center shrink-0">
                    {kuis.kode}
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-bold text-slate-900 text-sm truncate">{kuis.judul}</h2>
                    <p className="text-xs text-slate-500">
                      {kuis.mapel} · {kuis.kelas}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">{itemSoal.length} soal</span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-semibold ${
                      kuis.status === 'Siap'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {kuis.status}
                  </span>
                </div>

                {/* Progress Bar Bloom */}
                <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden flex">
                  <div style={{ width: `${proporsi.rendah}%` }} className="bg-amber-400" />
                  <div style={{ width: `${proporsi.sedang}%` }} className="bg-emerald-400" />
                  <div style={{ width: `${proporsi.tinggi}%` }} className="bg-indigo-400" />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setKuisTerpilihId(kuis.id)}
                  className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    terpilih
                      ? 'bg-blue-50 text-blue-700 border border-blue-200'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Lihat soal
                </button>
                <button
                  type="button"
                  onClick={() => setKuisTerpilihId(kuis.id)}
                  className="py-2 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleHapusKuis(kuis.id)}
                  aria-label={`Hapus kuis ${kuis.judul}`}
                  className="py-2 px-2.5 rounded-xl border border-rose-200 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                >
                  Hapus
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {/* Legenda Level Bloom */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> C1–C2
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" /> C3
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-indigo-400" /> C4–C6 (HOTS)
        </span>
      </div>

      {/* Panel Detail Soal dalam Kuis Terpilih */}
      {kuisAktif && (
        <Card>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Soal dalam kuis: {kuisAktif.judul}
              </h3>
              <p className="text-xs text-slate-500">
                {kuisAktif.mapel} · {kuisAktif.kelas} · {soalKuisAktif.length} soal
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigate('/guru/sesi')}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition cursor-pointer"
              >
                Pakai di sesi
              </button>
              <button
                type="button"
                onClick={() => navigate('/guru/soal/tambah')}
                className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition cursor-pointer"
              >
                + Tambah soal ke kuis
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2.5 pr-3 font-semibold">No</th>
                  <th className="py-2.5 px-3 font-semibold">Soal</th>
                  <th className="py-2.5 px-3 font-semibold">Bloom</th>
                  <th className="py-2.5 px-3 font-semibold">Tipe</th>
                  <th className="py-2.5 px-3 font-semibold">Durasi</th>
                  <th className="py-2.5 pl-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {soalKuisAktif.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-xs text-slate-400">
                      Belum ada soal pada kuis ini. Klik &quot;+ Tambah soal ke kuis&quot; untuk menambahkan.
                    </td>
                  </tr>
                ) : (
                  soalKuisAktif.map((item, idx) => (
                    <tr key={item.id ?? idx} className="hover:bg-slate-50/70">
                      <td className="py-3 pr-3 text-slate-500">{idx + 1}</td>
                      <td className="py-3 px-3 text-slate-800 font-medium">{item.teks}</td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-xs font-semibold">
                          {item.level || item.bloom || 'C2'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-slate-600 text-xs">
                        {item.tipe || 'Pilihan ganda'}
                      </td>
                      <td className="py-3 px-3 text-slate-500 text-xs">
                        {item.durasi ? `${item.durasi} dtk` : '30 dtk'}
                      </td>
                      <td className="py-3 pl-3 text-right text-xs whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => navigate(`/guru/soal/${item.id}/edit`)}
                          className="text-blue-600 hover:underline mr-3 cursor-pointer"
                        >
                          Edit
                        </button>
                        {onHapus && (
                          <button
                            type="button"
                            onClick={() => onHapus(item.id)}
                            className="text-rose-600 hover:underline cursor-pointer"
                          >
                            Hapus
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Modal Tambah Kuis Baru */}
      {modalKuisTerbuka && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-lg">
            <h2 className="text-lg font-bold text-slate-900">Buat Kuis Baru</h2>
            <form onSubmit={handleTambahKuis} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Judul / Bab Kuis
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Bab 4 · Matriks"
                  value={formKuis.judul}
                  onChange={(e) => setFormKuis({ ...formKuis, judul: e.target.value })}
                  className={inputClass()}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mapel</label>
                  <select
                    value={formKuis.mapel}
                    onChange={(e) => setFormKuis({ ...formKuis, mapel: e.target.value })}
                    className={inputClass()}
                  >
                    <option>Matematika</option>
                    <option>Biologi</option>
                    <option>Sejarah</option>
                    <option>Informatika</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Kelas</label>
                  <input
                    type="text"
                    value={formKuis.kelas}
                    onChange={(e) => setFormKuis({ ...formKuis, kelas: e.target.value })}
                    className={inputClass()}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                <select
                  value={formKuis.status}
                  onChange={(e) => setFormKuis({ ...formKuis, status: e.target.value })}
                  className={inputClass()}
                >
                  <option value="Draf">Draf</option>
                  <option value="Siap">Siap</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalKuisTerbuka(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Simpan Kuis
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
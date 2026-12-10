import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import { inputClass } from '../../components/ui/FormField'
import { kelasList } from '../../data/kelas'
import { TIM } from '../../data/Siswa'
import { daftarSesiSelesai, hitungHasilSesi, rata } from '../../data/laporan'
import { usePengaturan } from '../../context/PengaturanContext'

const WARNA_TIM = { Ogan: 'bg-orange-400', Lematang: 'bg-emerald-400', Musi: 'bg-pink-400', Komering: 'bg-indigo-400' }
const MEDALI = ['🥇', '🥈', '🥉']
const RENTANG = [
  { label: '90–100', min: 90, max: 100, warna: 'bg-emerald-500' },
  { label: '80–89', min: 80, max: 89, warna: 'bg-teal-400' },
  { label: '70–79', min: 70, max: 79, warna: 'bg-amber-400' },
  { label: '60–69', min: 60, max: 69, warna: 'bg-orange-400' },
  { label: '< 60', min: 0, max: 59, warna: 'bg-rose-500' },
]

function Ringkasan({ icon, judul, nilai, ket, tone }) {
  return (
    <div className="bg-white rounded-2xl p-4 shadow-sm flex items-center gap-3">
      <span className={`w-12 h-12 rounded-xl grid place-items-center text-xl ${tone}`} aria-hidden="true">{icon}</span>
      <div>
        <div className="text-xs text-slate-500">{judul}</div>
        <div className="text-2xl font-bold leading-tight">{nilai}</div>
        <div className="text-xs text-slate-500">{ket}</div>
      </div>
    </div>
  )
}

// Unduh tabel peringkat sebagai CSV (bisa dibuka di Excel)
function unduhCsv(sesi, peserta, kkm) {
  const baris = [
    ['Peringkat', 'Nama', 'NIS', 'Tim', 'Benar', 'Salah', 'Nilai', 'Skor', 'Status'],
    ...peserta.map((p, i) => [i + 1, p.nama, p.nis, p.tim, p.benar, p.salah, p.nilai, p.skor, p.nilai >= kkm ? 'Tuntas' : 'Belum tuntas']),
  ]
  const isi = baris.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(';')).join('\n')
  const blob = new Blob(['﻿' + isi], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `Laporan ${sesi.nama} - ${sesi.kelas}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

export default function Laporan({ sesi }) {
  const { pengaturan } = usePengaturan()
  const kkm = Number(pengaturan.kkm) || 75
  const [params, setParams] = useSearchParams()

  const semuaSesi = useMemo(() => daftarSesiSelesai(sesi), [sesi])
  const [kelasF, setKelasF] = useState('Semua')
  const [cari, setCari] = useState('')
  const [urut, setUrut] = useState('skor')
  const [statusF, setStatusF] = useState('Semua')

  const sesiTersaring = kelasF === 'Semua' ? semuaSesi : semuaSesi.filter((s) => s.kelas === kelasF)
  const dipilih =
    sesiTersaring.find((s) => String(s.id) === params.get('sesi')) ?? sesiTersaring[0]

  const pilihSesi = (id) => setParams(id ? { sesi: String(id) } : {})

  // Ringkasan semua sesi (untuk tabel riwayat)
  const rekapSesi = useMemo(
    () =>
      semuaSesi.map((s) => {
        const h = hitungHasilSesi(s)
        const nilai = h.peserta.map((p) => p.nilai)
        return { ...s, rata: rata(nilai), tuntas: nilai.length ? Math.round((nilai.filter((n) => n >= kkm).length / nilai.length) * 100) : 0, hadir: h.peserta.length }
      }),
    [semuaSesi, kkm]
  )

  const hasil = useMemo(() => (dipilih ? hitungHasilSesi(dipilih) : null), [dipilih])

  if (!dipilih || !hasil) {
    return (
      <>
        <h1 className="text-2xl font-bold mb-4">Laporan</h1>
        <Card>
          <p className="text-center text-slate-500 py-10">
            Belum ada sesi yang selesai{kelasF !== 'Semua' && <> untuk kelas <b>{kelasF}</b></>}. 📭
          </p>
          {kelasF !== 'Semua' && (
            <div className="text-center"><Button variant="outline" onClick={() => setKelasF('Semua')}>Tampilkan semua kelas</Button></div>
          )}
        </Card>
      </>
    )
  }

  const { peserta, perSoal, tidakHadir, jumlahSoal } = hasil
  const urutan = [...peserta].sort((a, b) => b.skor - a.skor)
  const peringkat = new Map(urutan.map((p, i) => [p.id, i + 1]))
  const nilaiSemua = peserta.map((p) => p.nilai)
  const jmlTuntas = nilaiSemua.filter((n) => n >= kkm).length
  const persenTuntas = peserta.length ? Math.round((jmlTuntas / peserta.length) * 100) : 0
  const terbaik = urutan[0]

  const tabel = urutan
    .filter((p) => p.nama.toLowerCase().includes(cari.toLowerCase()) || p.nis.includes(cari))
    .filter((p) => statusF === 'Semua' || (statusF === 'Tuntas' ? p.nilai >= kkm : p.nilai < kkm))
    .sort((a, b) => (urut === 'nama' ? a.nama.localeCompare(b.nama) : urut === 'nilai' ? b.nilai - a.nilai : b.skor - a.skor))

  const distribusi = RENTANG.map((r) => ({ ...r, jumlah: nilaiSemua.filter((n) => n >= r.min && n <= r.max).length }))
  const maksDistribusi = Math.max(1, ...distribusi.map((d) => d.jumlah))

  const rekapTim = TIM.map((t) => {
    const anggota = peserta.filter((p) => p.tim === t)
    return { tim: t, jumlah: anggota.length, skor: anggota.reduce((a, p) => a + p.skor, 0), rata: rata(anggota.map((p) => p.nilai)) }
  }).sort((a, b) => b.skor - a.skor)
  const maksTim = Math.max(1, ...rekapTim.map((t) => t.skor))

  const soalSulit = [...perSoal].sort((a, b) => a.persen - b.persen).slice(0, 3)

  return (
    <div className="space-y-6">
      {/* Judul + aksi */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Laporan hasil belajar</h1>
          <p className="text-sm text-slate-500">Rekap nilai siswa dari sesi game yang sudah selesai. KKM: <b>{kkm}</b></p>
        </div>
        <div className="flex gap-2 print:hidden">
          <Button variant="outline" onClick={() => unduhCsv(dipilih, urutan, kkm)}>⬇️ Unduh CSV</Button>
          <Button onClick={() => window.print()}>🖨️ Cetak</Button>
        </div>
      </div>

      {/* Filter */}
      <Card className="print:hidden">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
          <label className="block">
            <span className="block font-medium text-slate-700 mb-1">Kelas</span>
            <select value={kelasF} onChange={(e) => { setKelasF(e.target.value); pilihSesi(null) }} className={inputClass()}>
              <option>Semua</option>
              {kelasList.map((k) => <option key={k.id}>{k.nama}</option>)}
            </select>
          </label>
          <label className="block sm:col-span-2">
            <span className="block font-medium text-slate-700 mb-1">Sesi game</span>
            <select value={String(dipilih.id)} onChange={(e) => pilihSesi(e.target.value)} className={inputClass()}>
              {sesiTersaring.map((s) => (
                <option key={s.id} value={String(s.id)}>{s.nama} · {s.kelas} · {s.jadwal || 'tanpa jadwal'}</option>
              ))}
            </select>
          </label>
        </div>
      </Card>

      {/* Info sesi */}
      <section className="rounded-2xl p-5 bg-gradient-to-r from-indigo-600 to-violet-500 text-white flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-indigo-100 text-sm">{dipilih.ket}</p>
          <h2 className="text-xl sm:text-2xl font-bold">{dipilih.nama}</h2>
          <p className="text-sm text-indigo-100 mt-1">{dipilih.kelas} · {dipilih.mode} · {jumlahSoal} soal · {dipilih.jadwal}</p>
        </div>
        {terbaik && (
          <div className="bg-white/20 rounded-xl px-4 py-3 text-sm">
            <div className="text-indigo-100">Juara sesi</div>
            <div className="font-bold text-lg">🏆 {terbaik.nama}</div>
            <div className="text-indigo-100">Nilai {terbaik.nilai} · Skor {terbaik.skor}</div>
          </div>
        )}
      </section>

      {/* Ringkasan */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Ringkasan icon="👥" tone="bg-indigo-100" judul="Peserta hadir" nilai={peserta.length} ket={`${tidakHadir} tidak hadir`} />
        <Ringkasan icon="📈" tone="bg-amber-100" judul="Rata-rata nilai" nilai={rata(nilaiSemua)} ket={`dari ${jumlahSoal} soal`} />
        <Ringkasan icon="⭐" tone="bg-emerald-100" judul="Tertinggi / terendah" nilai={`${Math.max(0, ...nilaiSemua)} / ${nilaiSemua.length ? Math.min(...nilaiSemua) : 0}`} ket="nilai siswa" />
        <Ringkasan icon="✅" tone="bg-teal-100" judul="Ketuntasan" nilai={`${persenTuntas}%`} ket={`${jmlTuntas} siswa ≥ KKM ${kkm}`} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Tabel peringkat */}
        <Card title="Peringkat siswa" className="xl:col-span-2">
          <div className="flex flex-wrap gap-2 mb-3 text-sm print:hidden">
            <input
              type="search" value={cari} onChange={(e) => setCari(e.target.value)}
              placeholder="Cari nama / NIS…" aria-label="Cari siswa"
              className={`${inputClass()} flex-1 min-w-40`}
            />
            <select value={statusF} onChange={(e) => setStatusF(e.target.value)} aria-label="Filter ketuntasan" className={`${inputClass()} !w-auto`}>
              <option>Semua</option><option>Tuntas</option><option>Belum tuntas</option>
            </select>
            <select value={urut} onChange={(e) => setUrut(e.target.value)} aria-label="Urutkan" className={`${inputClass()} !w-auto`}>
              <option value="skor">Urut: skor</option>
              <option value="nilai">Urut: nilai</option>
              <option value="nama">Urut: nama</option>
            </select>
          </div>

          <div className="overflow-x-auto max-h-[480px] overflow-y-auto print:max-h-none">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-white text-left text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-2 pr-2">#</th>
                  <th className="py-2 pr-2">Siswa</th>
                  <th className="py-2 pr-2">Tim</th>
                  <th className="py-2 pr-2 text-center">Benar</th>
                  <th className="py-2 pr-2 text-center">Nilai</th>
                  <th className="py-2 pr-2 text-right">Skor</th>
                  <th className="py-2 text-right">Status</th>
                </tr>
              </thead>
              <tbody>
                {tabel.map((p) => {
                  const rank = peringkat.get(p.id)
                  return (
                    <tr key={p.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                      <td className="py-2 pr-2 font-semibold">{MEDALI[rank - 1] ?? rank}</td>
                      <td className="py-2 pr-2">
                        <div className="font-medium">{p.nama}</div>
                        <div className="text-xs text-slate-500">NIS {p.nis}</div>
                      </td>
                      <td className="py-2 pr-2">
                        <span className="inline-flex items-center gap-1 text-xs">
                          <i className={`w-2 h-2 rounded-full ${WARNA_TIM[p.tim]}`} aria-hidden="true" />{p.tim}
                        </span>
                      </td>
                      <td className="py-2 pr-2 text-center">{p.benar}/{jumlahSoal}</td>
                      <td className="py-2 pr-2 text-center font-bold">{p.nilai}</td>
                      <td className="py-2 pr-2 text-right tabular-nums">{p.skor.toLocaleString('id-ID')}</td>
                      <td className="py-2 text-right">
                        <span className={`px-2 py-0.5 rounded text-xs font-semibold ${p.nilai >= kkm ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                          {p.nilai >= kkm ? 'Tuntas' : 'Remedial'}
                        </span>
                      </td>
                    </tr>
                  )
                })}
                {tabel.length === 0 && (
                  <tr><td colSpan={7} className="py-8 text-center text-slate-500">Tidak ada siswa yang cocok.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>

        <div className="space-y-6">
          {/* Distribusi nilai */}
          <Card title="Sebaran nilai">
            <ul className="space-y-2 text-sm">
              {distribusi.map((d) => (
                <li key={d.label} className="flex items-center gap-2">
                  <span className="w-14 shrink-0 text-slate-600">{d.label}</span>
                  <div className="flex-1 h-5 bg-slate-100 rounded">
                    <div className={`h-full rounded ${d.warna}`} style={{ width: `${(d.jumlah / maksDistribusi) * 100}%` }} />
                  </div>
                  <span className="w-8 text-right font-semibold">{d.jumlah}</span>
                </li>
              ))}
            </ul>
          </Card>

          {/* Rekap tim */}
          <Card title="Klasemen tim">
            <ul className="space-y-3 text-sm">
              {rekapTim.map((t, i) => (
                <li key={t.tim}>
                  <div className="flex justify-between font-medium mb-1">
                    <span>{MEDALI[i] ?? `${i + 1}.`} {t.tim} <span className="text-xs text-slate-500">({t.jumlah} siswa)</span></span>
                    <span className="tabular-nums">{t.skor.toLocaleString('id-ID')}</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded">
                    <div className={`h-full rounded ${WARNA_TIM[t.tim]}`} style={{ width: `${(t.skor / maksTim) * 100}%` }} />
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">Rata-rata nilai {t.rata}</div>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      {/* Analisis per soal */}
      <Card title="Analisis per soal" action={<span className="text-xs text-slate-500">% siswa menjawab benar</span>}>
        <div className="flex items-end gap-1 sm:gap-2 h-40" role="img" aria-label="Grafik persentase jawaban benar per soal">
          {perSoal.map((q) => (
            <div key={q.nomor} className="flex-1 flex flex-col items-center justify-end h-full">
              <span className="text-[10px] sm:text-xs text-slate-600 mb-1">{q.persen}%</span>
              <div
                className={`w-full rounded-t ${q.persen >= 70 ? 'bg-emerald-400' : q.persen >= 50 ? 'bg-amber-400' : 'bg-rose-400'}`}
                style={{ height: `${Math.max(q.persen, 3)}%` }}
                title={`Soal ${q.nomor}: ${q.persen}% benar`}
              />
              <span className="text-xs text-slate-500 mt-1">{q.nomor}</span>
            </div>
          ))}
        </div>
        <div className="mt-4 text-sm bg-amber-50 border border-amber-200 rounded-xl p-3">
          <b>💡 Perlu dibahas ulang:</b>{' '}
          {soalSulit.map((q) => `Soal ${q.nomor} (${q.persen}%)`).join(', ')}.
          {' '}Soal dengan jawaban benar di bawah 50% sebaiknya dibahas sebelum sesi berikutnya.
        </div>
      </Card>

      {/* Riwayat semua sesi */}
      <Card title="Riwayat sesi" className="print:hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-2 pr-2">Sesi</th>
                <th className="py-2 pr-2">Kelas</th>
                <th className="py-2 pr-2">Mode</th>
                <th className="py-2 pr-2 text-center">Hadir</th>
                <th className="py-2 pr-2 text-center">Rata-rata</th>
                <th className="py-2 pr-2">Ketuntasan</th>
                <th className="py-2" />
              </tr>
            </thead>
            <tbody>
              {rekapSesi.map((s) => {
                const aktif = String(s.id) === String(dipilih.id)
                return (
                  <tr key={s.id} className={`border-b border-slate-100 last:border-0 ${aktif ? 'bg-indigo-50' : ''}`}>
                    <td className="py-2 pr-2">
                      <div className="font-medium">{s.nama}</div>
                      <div className="text-xs text-slate-500">{s.jadwal}</div>
                    </td>
                    <td className="py-2 pr-2">{s.kelas}</td>
                    <td className="py-2 pr-2">{s.mode}</td>
                    <td className="py-2 pr-2 text-center">{s.hadir}</td>
                    <td className="py-2 pr-2 text-center font-bold">{s.rata}</td>
                    <td className="py-2 pr-2 min-w-32">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 bg-slate-100 rounded">
                          <div className={`h-full rounded ${s.tuntas >= 75 ? 'bg-emerald-500' : 'bg-amber-400'}`} style={{ width: `${s.tuntas}%` }} />
                        </div>
                        <span className="text-xs w-9 text-right">{s.tuntas}%</span>
                      </div>
                    </td>
                    <td className="py-2 text-right">
                      <Button variant="ghost" className="!px-0" disabled={aktif}
                        onClick={() => { setKelasF('Semua'); pilihSesi(s.id); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>
                        {aktif ? 'Ditampilkan' : 'Lihat'}
                      </Button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}

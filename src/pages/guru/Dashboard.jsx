import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import HeroBanner from '../../components/dashboard/HeroBanner'
import StatCard from '../../components/dashboard/StatCard'
import GameModeCard from '../../components/dashboard/GameModeCard'
import NotificationList from '../../components/dashboard/NotificationList'
import SoalTable from '../../components/soal/SoalTable'
import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import Badge from '../../components/ui/Badge'
import { modeGame } from '../../data/dummy'
import { kelasList } from '../../data/kelas'
import { siswaAwal } from '../../data/Siswa'
import { daftarSesiSelesai, hitungHasilSesi, kodeLevel, rata } from '../../data/laporan'
import { usePengaturan } from '../../context/PengaturanContext'

const LEVEL = ['C1', 'C2', 'C3', 'C4', 'C5', 'C6']
const WARNA_LEVEL = { C1: 'bg-sky-400', C2: 'bg-emerald-400', C3: 'bg-amber-400', C4: 'bg-orange-400', C5: 'bg-rose-400', C6: 'bg-purple-400' }
const STATUS_SESI = {
  berlangsung: { label: 'Berlangsung', kelas: 'bg-teal-100 text-teal-800' },
  terjadwal: { label: 'Terjadwal', kelas: 'bg-indigo-100 text-indigo-700' },
}

export default function Dashboard({ soal, sesi }) {
  const { pengaturan } = usePengaturan()
  const kkm = Number(pengaturan.kkm) || 75

  // --- Bank soal ---
  const perLevel = LEVEL.map((l) => ({ level: l, jumlah: soal.filter((s) => kodeLevel(s.level) === l).length }))
  const maksLevel = Math.max(1, ...perLevel.map((l) => l.jumlah))
  const hots = perLevel.filter((l) => ['C4', 'C5', 'C6'].includes(l.level)).reduce((a, l) => a + l.jumlah, 0)
  const persenHots = soal.length ? Math.round((hots / soal.length) * 100) : 0

  // --- Sesi game ---
  const sesiAktif = sesi.filter((s) => s.status === 'berlangsung' || s.status === 'terjadwal')
    .sort((a, b) => (a.status === 'berlangsung' ? -1 : 0) - (b.status === 'berlangsung' ? -1 : 0))
  const berlangsung = sesi.filter((s) => s.status === 'berlangsung')

  // --- Hasil belajar (dari laporan) ---
  const selesai = useMemo(() => daftarSesiSelesai(sesi), [sesi])
  const hasilTerakhir = useMemo(() => {
    if (!selesai.length) return null
    const s = selesai[0]
    const nilai = hitungHasilSesi(s).peserta.map((p) => p.nilai)
    return { sesi: s, rata: rata(nilai), tuntas: nilai.length ? Math.round((nilai.filter((n) => n >= kkm).length / nilai.length) * 100) : 0 }
  }, [selesai, kkm])
  const rataSemua = useMemo(
    () => rata(selesai.map((s) => rata(hitungHasilSesi(s).peserta.map((p) => p.nilai)))),
    [selesai]
  )

  // --- Siswa ---
  const belumLogin = siswaAwal.filter((s) => s.akun !== 'Aktif').length
  const teraktif = [...siswaAwal].sort((a, b) => b.xp - a.xp).slice(0, 5)
  const namaKelas = (id) => kelasList.find((k) => k.id === id)?.nama ?? id

  // --- Notifikasi (mengikuti Pengaturan) ---
  const notifikasi = [
    ...(pengaturan.notifSesi
      ? [
          ...berlangsung.map((s) => ({ ikon: '🟢', judul: `${s.nama} sedang berlangsung`, ket: `${s.kelas} · kode ${s.kode}` })),
          ...(sesiAktif.find((s) => s.status === 'terjadwal')
            ? [{ ikon: '📅', judul: 'Sesi terjadwal berikutnya', ket: `${sesiAktif.find((s) => s.status === 'terjadwal').nama} · ${sesiAktif.find((s) => s.status === 'terjadwal').jadwal || '-'}` }]
            : []),
        ]
      : []),
    ...(pengaturan.notifSiswa && belumLogin
      ? [{ ikon: '⚠️', judul: `${belumLogin} siswa belum login`, ket: 'Cek di menu Kelas & siswa' }]
      : []),
    ...(pengaturan.notifSoal && persenHots < 30
      ? [{ ikon: '⭐', judul: 'Soal HOTS masih sedikit', ket: `Baru ${persenHots}% soal level C4–C6` }]
      : []),
  ]

  return (
    <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
      <div className="xl:col-span-3 space-y-6">
        <HeroBanner nama={pengaturan.namaGuru} />

        {/* Statistik utama */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard icon="📚" judul="Total soal" ket={`${hots} soal HOTS`} nilai={soal.length} persen={persenHots} />
          <StatCard icon="🎮" judul="Sesi game" ket={`${sesiAktif.length} aktif / terjadwal`} nilai={sesi.length} />
          <StatCard icon="👥" judul="Siswa" ket={`di ${kelasList.length} kelas`} nilai={siswaAwal.length} />
          <StatCard icon="📈" judul="Rata-rata nilai" ket={`semua sesi · KKM ${kkm}`} nilai={rataSemua} persen={rataSemua} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Sesi berikutnya */}
          <Card title="Sesi aktif & berikutnya" action={<Button to="/guru/sesi" variant="ghost" className="!px-0">Semua sesi →</Button>}>
            {sesiAktif.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">Belum ada sesi terjadwal.</p>
            ) : (
              <ul className="divide-y divide-slate-100 text-sm">
                {sesiAktif.slice(0, 4).map((s) => (
                  <li key={s.id} className="py-2 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-medium truncate">{s.nama}</div>
                      <div className="text-xs text-slate-500">{s.kelas} · {s.mode} · {s.jadwal || 'belum dijadwalkan'}</div>
                    </div>
                    <span className={`shrink-0 px-2 py-0.5 rounded text-xs font-semibold ${STATUS_SESI[s.status].kelas}`}>
                      {STATUS_SESI[s.status].label}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {/* Sebaran level Bloom */}
          <Card title="Sebaran level soal" action={<Button to="/guru/soal" variant="ghost" className="!px-0">Bank soal →</Button>}>
            <div className="flex items-end gap-2 h-32" role="img" aria-label="Grafik jumlah soal per level Bloom">
              {perLevel.map((l) => (
                <div key={l.level} className="flex-1 flex flex-col items-center justify-end h-full">
                  <span className="text-xs font-semibold mb-1">{l.jumlah}</span>
                  <div className={`w-full rounded-t ${WARNA_LEVEL[l.level]}`} style={{ height: `${Math.max((l.jumlah / maksLevel) * 100, 3)}%` }} />
                  <span className="mt-1"><Badge>{l.level}</Badge></span>
                </div>
              ))}
            </div>
          </Card>

          {/* Hasil sesi terakhir */}
          <Card title="Hasil sesi terakhir" action={<Button to="/guru/laporan" variant="ghost" className="!px-0">Laporan →</Button>}>
            {hasilTerakhir ? (
              <div className="text-sm">
                <div className="font-semibold">{hasilTerakhir.sesi.nama}</div>
                <div className="text-xs text-slate-500 mb-3">{hasilTerakhir.sesi.kelas} · {hasilTerakhir.sesi.jadwal}</div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-slate-50 rounded-xl p-3">
                    <div className="text-xs text-slate-500">Rata-rata</div>
                    <div className="text-2xl font-bold">{hasilTerakhir.rata}</div>
                  </div>
                  <div className="bg-slate-50 rounded-xl p-3">
                    <div className="text-xs text-slate-500">Tuntas (≥ {kkm})</div>
                    <div className="text-2xl font-bold">{hasilTerakhir.tuntas}%</div>
                  </div>
                </div>
                <Link to={`/guru/laporan?sesi=${hasilTerakhir.sesi.id}`} className="inline-block mt-3 text-indigo-600 font-semibold hover:underline">
                  Lihat detail nilai siswa →
                </Link>
              </div>
            ) : (
              <p className="text-sm text-slate-500 py-6 text-center">Belum ada sesi yang selesai.</p>
            )}
          </Card>

          {/* Siswa teraktif */}
          <Card title="Siswa teraktif" action={<Button to="/guru/kelas" variant="ghost" className="!px-0">Kelas →</Button>}>
            <ol className="space-y-2 text-sm">
              {teraktif.map((s, i) => (
                <li key={s.id} className="flex items-center gap-3">
                  <span className="w-6 text-center" aria-hidden="true">{['🥇', '🥈', '🥉'][i] ?? `${i + 1}.`}</span>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate">{s.nama}</div>
                    <div className="text-xs text-slate-500">{namaKelas(s.kelasId)} · Tim {s.tim}</div>
                  </div>
                  <span className="font-semibold tabular-nums">{s.xp.toLocaleString('id-ID')} XP</span>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <Card
          title="Soal terbaru"
          action={<Button to="/guru/soal/tambah" variant="ghost" className="!px-0">+ Tambah soal</Button>}
        >
          <SoalTable soal={soal.slice(0, 5)} />
        </Card>
      </div>

      <div className="space-y-4">
        <NotificationList items={notifikasi.length ? notifikasi : [{ ikon: '🎉', judul: 'Tidak ada notifikasi', ket: 'Semua beres' }]} />
        <div className="space-y-4">
          {modeGame.map((g) => <GameModeCard key={g.kode} {...g} />)}
        </div>
        <Card title="Tips hari ini">
          <p className="text-sm text-slate-600">
            Campur level Bloom: mulai C1–C2 untuk pemanasan, lalu naikkan ke C3–C4.
          </p>
        </Card>
      </div>
    </div>
  )
}

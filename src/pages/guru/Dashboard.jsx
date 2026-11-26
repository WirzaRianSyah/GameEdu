import HeroBanner from '../../components/dashboard/HeroBanner'
import StatCard from '../../components/dashboard/StatCard'
import GameModeCard from '../../components/dashboard/GameModeCard'
import NotificationList from '../../components/dashboard/NotificationList'
import SoalTable from '../../components/soal/SoalTable'
import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import { modeGame, notifikasi } from '../../data/dummy'

export default function Dashboard({ soal, sesi }) {
  const hots = soal.filter((s) => ['C4', 'C5', 'C6'].includes(s.level)).length
  const persenHots = soal.length ? Math.round((hots / soal.length) * 100) : 0

  return (
    <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
      <div className="xl:col-span-3 space-y-6">
        <HeroBanner />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard icon="📚" judul="Total soal" ket="Bab 1 · Bangun Datar" nilai={soal.length} />
          <StatCard icon="🎮" judul="Sesi game" ket="Sudah dibuat" nilai={sesi.length} />
          <StatCard icon="⭐" judul="Soal HOTS" ket="Level C4 – C6" nilai={hots} persen={persenHots} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="space-y-4">
            {modeGame.map((g) => <GameModeCard key={g.kode} {...g} />)}
          </div>

          <Card
            title="Soal terbaru"
            action={<Button to="/guru/soal/tambah" variant="ghost" className="!px-0">+ Tambah soal</Button>}
            className="lg:col-span-2"
          >
            <SoalTable soal={soal.slice(0, 5)} />
          </Card>
        </div>
      </div>

      <div className="space-y-4">
        <NotificationList items={notifikasi} />
        <Card title="Tips hari ini">
          <p className="text-sm text-slate-600">
            Campur level Bloom: mulai C1–C2 untuk pemanasan, lalu naikkan ke C3–C4.
          </p>
        </Card>
      </div>
    </div>
  )
}

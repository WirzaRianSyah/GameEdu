import Button from '../ui/Button'

const papan = ['A', '', '', 'B', '', '★', '', '', 'C', '', '', 'D']

export default function HeroBanner({ nama = 'Guru' }) {
  return (
    <section className="rounded-2xl p-6 bg-gradient-to-r from-indigo-600 to-violet-500 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
      <div>
        <p className="text-indigo-100 text-sm mb-1">Selamat datang, {nama} 👋</p>
        <h1 className="text-2xl sm:text-3xl font-bold mb-4">Ubah bab jadi<br />arena kelas</h1>
        <Button to="/guru/sesi" variant="outline" className="bg-white !text-indigo-700 border-white">
          Buat sesi game →
        </Button>
      </div>
      {/* Ilustrasi papan game, hanya hiasan */}
      <div className="grid grid-cols-4 gap-2" aria-hidden="true">
        {papan.map((k, i) => (
          <div
            key={i}
            className={`w-9 h-9 sm:w-10 sm:h-10 rounded-lg grid place-items-center font-bold ${
              k === '' ? 'bg-white/20' : k === '★' ? 'bg-amber-300 text-indigo-900' : 'bg-white text-indigo-700'
            }`}
          >
            {k}
          </div>
        ))}
      </div>
    </section>
  )
}

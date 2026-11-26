export default function StatCard({ icon, judul, ket, nilai, persen }) {
  return (
    <div className="bg-white rounded-2xl p-4 shadow-sm">
      <div className="flex items-center gap-2">
        <span className="text-xl" aria-hidden="true">{icon}</span>
        <div>
          <div className="text-sm font-semibold">{judul}</div>
          <div className="text-xs text-slate-500">{ket}</div>
        </div>
      </div>
      <div className="text-2xl font-bold mt-3">{nilai}</div>
      {persen !== undefined && (
        <div
          className="h-1.5 bg-slate-100 rounded mt-2"
          role="progressbar"
          aria-label={judul}
          aria-valuenow={persen}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="h-full bg-indigo-500 rounded" style={{ width: `${persen}%` }} />
        </div>
      )}
    </div>
  )
}

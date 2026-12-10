export default function GameModeCard({ kode, nama, ket, warna }) {
  return (
    <div className="bg-white rounded-2xl p-4 shadow-sm flex gap-3">
      <div className={`w-12 h-12 shrink-0 rounded-xl grid place-items-center font-bold ${warna}`} aria-hidden="true">
        {kode}
      </div>
      <div>
        <h3 className="font-semibold">{nama}</h3>
        <p className="text-xs text-slate-500">{ket}</p>
      </div>
    </div>
  )
}

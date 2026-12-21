// Tampilan kode room / pairing berukuran besar agar terbaca dari belakang kelas
export default function RoomCode({ kode, label = 'Kode Room', besar = false }) {
  return (
    <div className="inline-flex flex-col items-center justify-center rounded-2xl bg-slate-900/90 border-2 border-indigo-400/60 px-6 py-4 shadow-lg">
      <span className="text-[24px] leading-none font-semibold text-indigo-300 uppercase tracking-widest mb-2">
        {label}
      </span>
      <span
        className={`font-mono font-black tracking-[0.2em] text-white leading-none ${
          besar ? 'text-7xl' : 'text-5xl'
        }`}
      >
        {kode}
      </span>
    </div>
  );
}

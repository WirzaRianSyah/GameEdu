// Label mode di bar atas smartboard: realtime (HP siswa) atau demo (jawaban disimulasikan)
export default function LabelMode({ mode, koneksi }) {
  if (mode === 'demo') {
    return (
      <div className="px-4 py-1 rounded-full bg-amber-500/20 border border-amber-400/60 text-amber-200 text-sm font-bold tracking-wide">
        🎭 MODE DEMO — jawaban siswa disimulasikan
      </div>
    );
  }

  const gaya = {
    terhubung: ['bg-emerald-500/15 border-emerald-400/60 text-emerald-200', 'bg-emerald-400', 'LIVE — jawaban dari HP siswa'],
    menghubungkan: ['bg-sky-500/15 border-sky-400/60 text-sky-200', 'bg-sky-400 animate-pulse', 'Menghubungkan ke server realtime…'],
    terputus: ['bg-rose-500/15 border-rose-400/60 text-rose-200', 'bg-rose-400 animate-pulse', 'Terputus — menyambung lagi…'],
    ditolak: ['bg-rose-500/15 border-rose-400/60 text-rose-200', 'bg-rose-400', 'Realtime ditolak server'],
  }[koneksi] || [];

  return (
    <div className={`px-4 py-1 rounded-full border text-sm font-bold tracking-wide flex items-center gap-2 ${gaya[0]}`}>
      <span className={`w-2.5 h-2.5 rounded-full ${gaya[1]}`} aria-hidden="true" />
      {gaya[2]}
    </div>
  );
}

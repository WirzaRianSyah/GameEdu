import { infoTim } from '../../theme/tokens';

// Satu petak sawah pada papan 5x5
export default function SawahPlot({ petak, bisaDipilih = false, sedangSimpan = false, onPilih }) {
  const dimiliki = Boolean(petak.tim_pemilik);
  const tim = dimiliki ? infoTim(petak.tim_pemilik) : null;
  const bintang = Number(petak.nilai) === 500;

  return (
    <button
      type="button"
      disabled={!bisaDipilih || dimiliki || sedangSimpan}
      onClick={() => onPilih && onPilih(petak)}
      style={
        dimiliki
          ? { backgroundColor: tim.bg, color: tim.fg, borderColor: '#ffffff' }
          : undefined
      }
      className={`relative rounded-2xl border-2 flex flex-col items-center justify-center p-1.5 transition-all duration-500 ${
        dimiliki
          ? 'shadow-lg scale-[1.02]'
          : bisaDipilih
          ? 'bg-slate-800/95 border-amber-300 text-white hover:bg-indigo-900 hover:scale-105 cursor-pointer ring-2 ring-amber-300/60'
          : bintang
          ? 'bg-amber-950/70 border-amber-500/70 text-amber-200'
          : 'bg-slate-800/80 border-slate-700 text-slate-200'
      }`}
    >
      <span className="text-[24px] font-black leading-none tabular-nums">
        {bintang ? '★ ' : ''}
        {petak.nilai}
      </span>
      <span
        title={dimiliki ? `${tim.nama} (${petak.nilai})` : undefined}
        className="text-[24px] font-bold leading-tight mt-0.5 truncate max-w-full"
      >
        {dimiliki ? `${tim.ikon} ${tim.kode}` : bisaDipilih ? 'Pilih' : '·'}
      </span>
    </button>
  );
}

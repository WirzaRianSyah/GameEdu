import { GAYA_OPSI } from '../../theme/tokens';

// Tombol jawaban besar di HP siswa: warna & bentuk sama dengan OptionTile smartboard, tanpa info kunci
export default function TombolOpsi({ huruf, teks, onClick, disabled = false, dipilih = false, besar = true }) {
  const gaya = GAYA_OPSI[huruf] || GAYA_OPSI.A;
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-pressed={dipilih}
      className={`w-full rounded-2xl border-2 flex items-center gap-3 text-left font-bold transition active:scale-[0.98] cursor-pointer disabled:cursor-not-allowed ${
        besar ? 'px-4 py-5 text-xl min-h-[88px]' : 'px-4 py-3 text-lg'
      } ${gaya.bg} ${dipilih ? 'border-white ring-4 ring-white/60' : `${gaya.border} ${disabled ? 'opacity-50' : ''}`}`}
    >
      <span
        className="w-11 h-11 shrink-0 rounded-xl bg-black/25 grid place-items-center text-2xl font-black"
        aria-label={`${gaya.namaBentuk} ${huruf}`}
      >
        {gaya.bentuk}
      </span>
      <span className="font-black shrink-0">{huruf}.</span>
      <span className="flex-1 break-words leading-snug">{teks}</span>
    </button>
  );
}

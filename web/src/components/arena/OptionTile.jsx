// Kartu pilihan jawaban: wajib memuat huruf + bentuk + warna kontras tinggi (aksesibel buta warna)
const GAYA_OPSI = {
  A: {
    bentuk: '▲',
    namaBentuk: 'Segitiga',
    bg: 'bg-rose-600',
    border: 'border-rose-400',
    bar: 'bg-rose-300',
  },
  B: {
    bentuk: '◆',
    namaBentuk: 'Belah ketupat',
    bg: 'bg-sky-600',
    border: 'border-sky-400',
    bar: 'bg-sky-300',
  },
  C: {
    bentuk: '●',
    namaBentuk: 'Lingkaran',
    bg: 'bg-amber-500 text-slate-950',
    border: 'border-amber-300',
    bar: 'bg-amber-200',
  },
  D: {
    bentuk: '■',
    namaBentuk: 'Kotak',
    bg: 'bg-emerald-600',
    border: 'border-emerald-400',
    bar: 'bg-emerald-300',
  },
};

export default function OptionTile({
  huruf = 'A',
  teks = '',
  terungkap = false,
  isKunci = false,
  jumlahPemilih = 0,
  totalPemilih = 0,
}) {
  const gaya = GAYA_OPSI[huruf] || GAYA_OPSI.A;
  const persen =
    totalPemilih > 0 ? Math.round((Number(jumlahPemilih) / Number(totalPemilih)) * 100) : 0;

  // Sebelum jawaban dibuka, isKunci TIDAK boleh mempengaruhi tampilan sama sekali
  const sorotBenar = terungkap && isKunci;
  const redupSalah = terungkap && !isKunci;

  return (
    <div
      className={`relative rounded-2xl border-2 px-6 py-4 flex flex-col justify-between gap-2 transition-all duration-300 overflow-hidden ${
        gaya.bg
      } ${
        sorotBenar
          ? 'border-white ring-4 ring-emerald-300 scale-[1.02] shadow-2xl'
          : redupSalah
          ? `${gaya.border} opacity-45`
          : `${gaya.border} shadow-lg`
      }`}
    >
      <div className="relative z-10 flex items-center gap-4">
        <span
          className="w-12 h-12 shrink-0 rounded-xl bg-black/25 flex items-center justify-center text-3xl font-black"
          aria-label={`${gaya.namaBentuk} ${huruf}`}
        >
          {gaya.bentuk}
        </span>
        <span className="text-[28px] font-extrabold shrink-0">{huruf}.</span>
        <span className="text-[26px] font-bold leading-snug flex-1 break-words">{teks}</span>

        {sorotBenar && (
          <span className="shrink-0 px-3 py-1 rounded-xl bg-white text-emerald-800 text-[24px] font-black">
            ✓ BENAR
          </span>
        )}
      </div>

      {terungkap && (
        <div className="relative z-10 flex items-center gap-3 mt-1">
          <div className="flex-1 h-3 rounded-full bg-black/25 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${gaya.bar}`}
              style={{ width: `${persen}%` }}
            />
          </div>
          <span className="text-[24px] font-extrabold tabular-nums">
            {jumlahPemilih} ({persen}%)
          </span>
        </div>
      )}
    </div>
  );
}

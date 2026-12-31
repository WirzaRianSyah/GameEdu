import { GAYA_OPSI } from '../../theme/tokens';

// Kartu pilihan jawaban: wajib memuat huruf + bentuk + warna kontras tinggi (aksesibel buta warna)

export default function OptionTile({
  huruf = 'A',
  teks = '',
  terungkap = false,
  isKunci = false,
  jumlahPemilih = 0,
  totalPemilih = 0,
  padat = false,
}) {
  const gaya = GAYA_OPSI[huruf] || GAYA_OPSI.A;
  const persen =
    totalPemilih > 0 ? Math.round((Number(jumlahPemilih) / Number(totalPemilih)) * 100) : 0;

  // Sebelum jawaban dibuka, isKunci TIDAK boleh mempengaruhi tampilan sama sekali
  const sorotBenar = terungkap && isKunci;
  const redupSalah = terungkap && !isKunci;

  return (
    <div
      className={`relative rounded-2xl border-2 flex flex-col justify-between transition-all duration-300 overflow-hidden ${
        padat ? 'px-4 py-2.5 gap-1.5' : 'px-6 py-4 gap-2'
      } ${gaya.bg} ${
        sorotBenar
          ? 'border-white ring-4 ring-emerald-300 shadow-2xl'
          : redupSalah
          ? `${gaya.border} opacity-45`
          : `${gaya.border} shadow-lg`
      }`}
    >
      <div className="relative z-10 flex items-center gap-3">
        <span
          className={`shrink-0 rounded-xl bg-black/25 flex items-center justify-center font-black ${
            padat ? 'w-10 h-10 text-2xl' : 'w-12 h-12 text-3xl'
          }`}
          aria-label={`${gaya.namaBentuk} ${huruf}`}
        >
          {gaya.bentuk}
        </span>
        <span className={`${padat ? 'text-[24px]' : 'text-[28px]'} font-extrabold shrink-0`}>
          {huruf}.
        </span>
        <span className={`${padat ? 'text-[24px]' : 'text-[26px]'} font-bold leading-snug flex-1 break-words`}>
          {teks}
        </span>

        {sorotBenar && (
          <span className="shrink-0 px-3 py-0.5 rounded-xl bg-white text-emerald-800 text-[24px] font-black">
            ✓ BENAR
          </span>
        )}
      </div>

      {terungkap && (
        <div className="relative z-10 flex items-center gap-3 mt-0.5">
          <div className="flex-1 h-2.5 rounded-full bg-black/25 overflow-hidden">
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

import { infoTim } from '../../theme/tokens';

// Lencana tim resmi DOLAN memakai warna tema dari theme/tokens.js
export default function TeamBadge({ tim, skor, ukuran = 'normal' }) {
  const t = infoTim(tim);
  const padat = ukuran === 'kecil';

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full font-extrabold shadow-sm ${
        padat ? 'px-3 py-1 text-[24px]' : 'px-4 py-1.5 text-[24px]'
      }`}
      style={{ backgroundColor: t.bg, color: t.fg }}
    >
      <span aria-hidden="true">{t.ikon}</span>
      <span>{t.nama}</span>
      {skor !== undefined && (
        <span className="ml-1 font-black tabular-nums">
          {Number(skor).toLocaleString('id-ID')}
        </span>
      )}
    </span>
  );
}

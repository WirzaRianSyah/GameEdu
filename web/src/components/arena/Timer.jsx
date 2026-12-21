// Lingkaran hitung mundur SVG untuk waktu soal di smartboard
export default function Timer({ durasiDetik = 30, sisaDetik = 0 }) {
  const total = Math.max(1, Number(durasiDetik));
  const sisa = Math.max(0, Math.min(total, Number(sisaDetik)));
  const rasio = sisa / total;
  const radius = 44;
  const keliling = 2 * Math.PI * radius;
  const offset = keliling * (1 - rasio);

  const warna =
    sisa <= 5 ? '#f43f5e' : sisa <= Math.ceil(total * 0.35) ? '#f59e0b' : '#2dd4bf';

  return (
    <div
      className="relative w-28 h-28 shrink-0 flex items-center justify-center"
      role="timer"
      aria-label={`Sisa waktu ${sisa} detik`}
    >
      <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="rgba(15, 23, 42, 0.9)"
          stroke="#1e293b"
          strokeWidth="10"
        />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke={warna}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={keliling}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 0.35s linear, stroke 0.25s ease' }}
        />
      </svg>
      <span
        className={`absolute text-3xl font-black tabular-nums ${
          sisa <= 5 ? 'text-rose-400 animate-pulse' : 'text-white'
        }`}
      >
        {sisa}
      </span>
    </div>
  );
}

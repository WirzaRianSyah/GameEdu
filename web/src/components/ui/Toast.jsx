import { useEffect } from 'react';

// Notifikasi melayang untuk pesan berhasil atau gagal
export default function Toast({ pesan, tipe = 'sukses', onTutup }) {
  useEffect(() => {
    if (!pesan || !onTutup) return;
    const t = setTimeout(onTutup, 3000);
    return () => clearTimeout(t);
  }, [pesan, onTutup]);

  if (!pesan) return null;

  const warna =
    tipe === 'gagal'
      ? 'bg-rose-700 text-white'
      : 'bg-slate-900 text-white';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg text-sm font-medium max-w-sm ${warna}`}
    >
      <span>{tipe === 'gagal' ? '⚠️' : '✅'}</span>
      <span className="flex-1">{pesan}</span>
      {onTutup && (
        <button
          type="button"
          onClick={onTutup}
          aria-label="Tutup notifikasi"
          className="text-white/80 hover:text-white text-xs font-bold cursor-pointer"
        >
          ✕
        </button>
      )}
    </div>
  );
}

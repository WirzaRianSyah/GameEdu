import { useEffect } from 'react';

// Dialog modal bersama untuk form maupun konfirmasi hapus
export default function Modal({ terbuka, judul, subjudul, onTutup, lebar = 'max-w-md', children }) {
  useEffect(() => {
    if (!terbuka) return;
    const saatTombol = (e) => {
      if (e.key === 'Escape' && onTutup) onTutup();
    };
    window.addEventListener('keydown', saatTombol);
    return () => window.removeEventListener('keydown', saatTombol);
  }, [terbuka, onTutup]);

  if (!terbuka) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
      onClick={onTutup}
      role="dialog"
      aria-modal="true"
      aria-label={judul}
    >
      <div
        className={`bg-white rounded-2xl border border-slate-200 w-full ${lebar} p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto`}
        onClick={(e) => e.stopPropagation()}
      >
        {(judul || onTutup) && (
          <div className="flex items-start justify-between gap-3">
            <div>
              {judul && <h2 className="text-lg font-bold text-slate-900">{judul}</h2>}
              {subjudul && <p className="text-xs text-slate-500 mt-0.5">{subjudul}</p>}
            </div>
            {onTutup && (
              <button
                type="button"
                onClick={onTutup}
                aria-label="Tutup modal"
                className="text-slate-400 hover:text-slate-700 text-sm font-bold px-2 py-1 rounded-lg cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

// Kerangka layar penuh 16:9 berlatar gelap untuk tampilan smartboard (/arena/*)
export default function ArenaLayout({
  children,
  kembaliKe = '/arena/beranda',
  tampilkanKembali = true,
  aksiKanan = null,
}) {
  const navigate = useNavigate();
  const [layarPenuh, setLayarPenuh] = useState(
    () => typeof document !== 'undefined' && Boolean(document.fullscreenElement)
  );

  const toggleLayarPenuh = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Abaikan jika browser menolak fullscreen tanpa gestur langsung
    }
  }, []);

  useEffect(() => {
    const saatBerubah = () => setLayarPenuh(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', saatBerubah);
    return () => document.removeEventListener('fullscreenchange', saatBerubah);
  }, []);

  // Pintasan keyboard: F = layar penuh
  useEffect(() => {
    const saatTombol = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleLayarPenuh();
      }
    };
    window.addEventListener('keydown', saatTombol);
    return () => window.removeEventListener('keydown', saatTombol);
  }, [toggleLayarPenuh]);

  return (
    <div className="min-h-screen w-screen bg-[#060913] text-slate-100 flex items-center justify-center overflow-hidden select-none">
      {/* Panggung 16:9 yang mengecil/menyesuaikan layar (1920x1080 maupun 1280x720) */}
      <div
        className="relative bg-[#0b1020] flex flex-col overflow-hidden shadow-2xl border border-slate-800/70"
        style={{
          width: 'min(100vw, calc(100vh * 16 / 9))',
          height: 'min(100vh, calc(100vw * 9 / 16))',
        }}
      >
        {/* Bar kontrol atas yang ringkas */}
        <header className="shrink-0 flex items-center justify-between gap-4 px-6 py-2.5 bg-[#0f162b]/90 border-b border-slate-800">
          <div className="flex items-center gap-3">
            {tampilkanKembali && (
              <button
                type="button"
                onClick={() => navigate(kembaliKe)}
                className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-semibold transition cursor-pointer"
              >
                ← Kembali
              </button>
            )}
            <span className="font-extrabold tracking-wide text-indigo-300 text-base">
              DOLAN · SMARTBOARD
            </span>
          </div>

          <div className="px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-200 text-xs font-semibold tracking-wide">
            Mode demo — jawaban siswa disimulasikan
          </div>

          <div className="flex items-center gap-2">
            {aksiKanan}
            <button
              type="button"
              onClick={toggleLayarPenuh}
              title="Tekan F untuk layar penuh"
              className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-semibold transition cursor-pointer"
            >
              {layarPenuh ? '⤢ Keluar penuh (F)' : '⛶ Layar penuh (F)'}
            </button>
          </div>
        </header>

        {/* Area utama panggung */}
        <main className="flex-1 min-h-0 p-6 flex flex-col overflow-hidden">{children}</main>
      </div>
    </div>
  );
}

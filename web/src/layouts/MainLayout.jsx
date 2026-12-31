import { Link } from 'react-router-dom';

// Kerangka halaman uji siswa (/main/*): tampilan HP, tanpa sidebar guru
export default function MainLayout({ judul = 'DOLAN', kembaliKe = null, kanan = null, children }) {
  return (
    <div className="min-h-dvh bg-[#0b1020] text-slate-100 flex justify-center">
      <div className="w-full max-w-md flex flex-col min-h-dvh">
        <header className="sticky top-0 z-10 flex items-center justify-between gap-3 px-4 py-3 bg-[#0f162b]/95 backdrop-blur border-b border-slate-800">
          <div className="flex items-center gap-2 min-w-0">
            {kembaliKe && (
              <Link
                to={kembaliKe}
                aria-label="Kembali"
                className="w-9 h-9 grid place-items-center rounded-lg bg-slate-800 hover:bg-slate-700 text-lg shrink-0"
              >
                ←
              </Link>
            )}
            <h1 className="font-extrabold text-lg truncate">{judul}</h1>
          </div>
          {kanan}
        </header>

        <main className="flex-1 flex flex-col px-4 py-4 gap-4">{children}</main>

        <footer className="px-4 py-3 text-center text-xs text-slate-500 border-t border-slate-800/70">
          Versi uji web — aplikasi resmi dibuat tim Pemrograman Mobile
        </footer>
      </div>
    </div>
  );
}

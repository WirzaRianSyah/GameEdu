import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const menu = [
  { to: '/guru/dashboard', label: 'Beranda', icon: '🏠' },
  { to: '/guru/soal', label: 'Bank soal', icon: '📝' },
  { to: '/guru/sesi', label: 'Sesi game', icon: '🎮' },
  { to: '/guru/kelas', label: 'Kelas & siswa', icon: '👥' },
  { to: '/guru/laporan', label: 'Laporan', icon: '📊' },
  { to: '/guru/pengaturan', label: 'Pengaturan', icon: '⚙️' },
];

// open & onClose dipakai di layar kecil (sidebar jadi menu geser)
export default function Sidebar({ open, onClose }) {
  const { guru, logout } = useAuth();
  const navigate = useNavigate();

  const namaGuru = guru?.nama || 'Guru';
  const mapelGuru = guru?.mapel || 'DOLAN';
  const inisial =
    namaGuru
      .trim()
      .split(/\s+/)
      .map((k) => k[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'GR';

  const keluar = () => {
    logout();
    if (onClose) onClose();
    navigate('/login', { replace: true });
  };

  return (
    <>
      {/* Latar gelap saat menu terbuka di HP */}
      {open && (
        <div className="fixed inset-0 bg-black/40 z-30 lg:hidden" onClick={onClose} aria-hidden="true" />
      )}

      <aside
        id="sidebar"
        className={`print:hidden fixed lg:static inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200 p-5 flex flex-col
          transform transition-transform duration-200 ${open ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}
      >
        <div className="flex items-center gap-2 mb-8">
          <div className="w-9 h-9 rounded-lg bg-indigo-600 text-white grid place-items-center font-bold" aria-hidden="true">
            D
          </div>
          <div className="font-bold leading-tight">
            DOLAN
            <div className="text-xs font-normal text-slate-500">Digital Olah Logika</div>
          </div>
        </div>

        <nav aria-label="Menu utama" className="space-y-1 text-sm">
          {menu.map((m) => (
            <NavLink
              key={m.to}
              to={m.to}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  isActive ? 'bg-indigo-50 text-indigo-700 font-semibold' : 'text-slate-700 hover:bg-slate-100'
                }`
              }
            >
              <span aria-hidden="true">{m.icon}</span> {m.label}
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto pt-6 border-t border-slate-100 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 shrink-0 rounded-full bg-emerald-400 text-slate-900 grid place-items-center font-bold" aria-hidden="true">
              {inisial}
            </div>
            <div className="text-sm min-w-0">
              <b className="block truncate">{namaGuru}</b>
              <div className="text-slate-500 text-xs truncate">{mapelGuru}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={keluar}
            className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-rose-600 border border-rose-200 hover:bg-rose-50 transition cursor-pointer"
          >
            Keluar
          </button>
        </div>
      </aside>
    </>
  );
}

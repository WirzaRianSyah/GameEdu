// Bar atas: hanya muncul di layar kecil, berisi tombol buka menu
export default function Topbar({ onMenu, menuOpen }) {
  return (
    <header className="lg:hidden print:hidden sticky top-0 z-20 flex items-center gap-3 bg-white border-b border-slate-200 px-4 py-3">
      <button
        type="button"
        onClick={onMenu}
        aria-label="Buka menu"
        aria-controls="sidebar"
        aria-expanded={menuOpen}
        className="p-2 rounded-lg hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>
      <span className="font-bold">GameEdu</span>
    </header>
  )
}

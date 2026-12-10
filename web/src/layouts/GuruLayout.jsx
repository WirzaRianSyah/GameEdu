import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from '../components/layout/Sidebar'
import Topbar from '../components/layout/Topbar'

export default function GuruLayout() {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div className="flex min-h-screen">
      {/* Link lompat ke konten untuk pengguna keyboard */}
      <a href="#konten" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 bg-white px-3 py-2 rounded">
        Lewati ke konten
      </a>

      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />

      <div className="flex-1 min-w-0">
        <Topbar onMenu={() => setMenuOpen(true)} menuOpen={menuOpen} />
        <main id="konten" className="p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

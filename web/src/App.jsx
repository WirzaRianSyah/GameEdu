import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { PengaturanProvider } from './context/PengaturanContext';
import RuteGuru from './components/RuteGuru';
import RuteArena from './components/RuteArena';
import GuruLayout from './layouts/GuruLayout';
import LoginPage from './pages/guru/LoginPage';
import Dashboard from './pages/guru/Dashboard';
import BankSoal from './pages/guru/BankSoal';
import TambahSoal from './pages/guru/TambahSoal';
import SesiGame from './pages/guru/SesiGame';
import BuatSesi from './pages/guru/BuatSesi';
import KelasSiswa from './pages/guru/Kelas & siswa';
import Laporan from './pages/guru/Laporan';
import Pengaturan from './pages/guru/Pengaturan';
import ArenaLoginPage from './pages/arena/ArenaLoginPage';
import ArenaBerandaPage from './pages/arena/ArenaBerandaPage';
import SpeedClashPage from './pages/arena/SpeedClashPage';
import RebutSawahPage from './pages/arena/RebutSawahPage';
import RuteSiswa from './components/RuteSiswa';
import MainMasukPage from './pages/main/MainMasukPage';
import MainBerandaPage from './pages/main/MainBerandaPage';
import MainRoomPage from './pages/main/MainRoomPage';
import MainLatihanPage from './pages/main/MainLatihanPage';
import MainLatihanKerjaPage from './pages/main/MainLatihanKerjaPage';
import MainPeringkatPage from './pages/main/MainPeringkatPage';

const halamanSiswa = [
  ['beranda', MainBerandaPage],
  ['room/:kodeRoom', MainRoomPage],
  ['latihan', MainLatihanPage],
  ['latihan/:kuisId', MainLatihanKerjaPage],
  ['peringkat', MainPeringkatPage],
];

export default function App() {
  return (
    <AuthProvider>
      <PengaturanProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />

            {/* Rute Smartboard Arena */}
            <Route path="/arena" element={<ArenaLoginPage />} />
            <Route
              path="/arena/beranda"
              element={
                <RuteArena>
                  <ArenaBerandaPage />
                </RuteArena>
              }
            />
            <Route
              path="/arena/speed/:kodeRoom"
              element={
                <RuteArena>
                  <SpeedClashPage />
                </RuteArena>
              }
            />
            <Route
              path="/arena/sawah/:kodeRoom"
              element={
                <RuteArena>
                  <RebutSawahPage />
                </RuteArena>
              }
            />
            <Route path="/arena/*" element={<Navigate to="/arena" replace />} />

            {/* Halaman uji siswa (dibuka di HP lewat browser) */}
            <Route path="/main" element={<MainMasukPage />} />
            {halamanSiswa.map(([jalur, Halaman]) => (
              <Route
                key={jalur}
                path={`/main/${jalur}`}
                element={
                  <RuteSiswa>
                    <Halaman />
                  </RuteSiswa>
                }
              />
            ))}
            <Route path="/main/*" element={<Navigate to="/main" replace />} />

            <Route path="/" element={<Navigate to="/guru/dashboard" replace />} />

            <Route
              path="/guru"
              element={
                <RuteGuru>
                  <GuruLayout />
                </RuteGuru>
              }
            >
              <Route index element={<Navigate to="/guru/dashboard" replace />} />
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="soal" element={<BankSoal />} />
              <Route path="soal/tambah" element={<TambahSoal />} />
              <Route path="soal/:id/edit" element={<TambahSoal />} />
              <Route path="sesi" element={<SesiGame />} />
              <Route path="sesi/buat" element={<BuatSesi />} />
              <Route path="kelas" element={<KelasSiswa />} />
              <Route path="laporan" element={<Laporan />} />
              <Route path="pengaturan" element={<Pengaturan />} />
            </Route>

            <Route path="*" element={<Navigate to="/guru/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
      </PengaturanProvider>
    </AuthProvider>
  );
}

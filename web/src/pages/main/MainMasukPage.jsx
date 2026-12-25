import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import MainLayout from '../../layouts/MainLayout';
import { ambilTokenSiswa, masukSiswa, simpanSesiSiswa } from '../../services/api';

export default function MainMasukPage() {
  const navigate = useNavigate();
  const [kodeKelas, setKodeKelas] = useState('');
  const [nis, setNis] = useState('');
  const [memproses, setMemproses] = useState(false);
  const [error, setError] = useState('');

  if (ambilTokenSiswa()) return <Navigate to="/main/beranda" replace />;

  const kirim = async (e) => {
    e.preventDefault();
    setError('');
    if (!kodeKelas.trim() || !nis.trim()) {
      setError('Kode kelas dan NIS wajib diisi');
      return;
    }
    setMemproses(true);
    try {
      const data = await masukSiswa(kodeKelas.trim(), nis.trim());
      simpanSesiSiswa(data.token, data.siswa);
      navigate('/main/beranda', { replace: true });
    } catch (err) {
      setError(err.message || 'Gagal masuk');
    } finally {
      setMemproses(false);
    }
  };

  return (
    <MainLayout judul="DOLAN · Siswa">
      <div className="flex-1 flex flex-col justify-center gap-6">
        <div className="text-center space-y-2">
          <div className="text-5xl" aria-hidden="true">🎮</div>
          <h2 className="text-2xl font-black">Masuk ke kelas</h2>
          <p className="text-slate-400">Pakai kode kelas dari guru dan NIS kamu</p>
        </div>

        <form onSubmit={kirim} className="space-y-4" noValidate>
          <label className="block space-y-1.5">
            <span className="font-semibold text-slate-300">Kode kelas</span>
            <input
              value={kodeKelas}
              onChange={(e) => setKodeKelas(e.target.value.toUpperCase())}
              placeholder="KLS-7Q2"
              autoCapitalize="characters"
              autoComplete="off"
              className="w-full rounded-xl bg-slate-900 border-2 border-slate-700 focus:border-indigo-400 outline-none px-4 py-3 text-xl font-mono tracking-wider"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="font-semibold text-slate-300">NIS</span>
            <input
              value={nis}
              onChange={(e) => setNis(e.target.value)}
              placeholder="20261001"
              inputMode="numeric"
              autoComplete="off"
              className="w-full rounded-xl bg-slate-900 border-2 border-slate-700 focus:border-indigo-400 outline-none px-4 py-3 text-xl font-mono tracking-wider"
            />
          </label>
          {error && (
            <p role="alert" className="rounded-xl bg-rose-950/60 border border-rose-700 text-rose-200 px-4 py-2.5 font-semibold">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={memproses}
            className="w-full py-4 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white text-xl font-black transition cursor-pointer disabled:opacity-60"
          >
            {memproses ? 'Memeriksa…' : 'Masuk'}
          </button>
        </form>
      </div>
    </MainLayout>
  );
}

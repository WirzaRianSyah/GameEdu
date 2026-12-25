import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import MainLayout from '../../layouts/MainLayout';
import { ambilBerandaSiswa, ambilInfoSiswa, hapusSesiSiswa } from '../../services/api';
import { infoTim, NAMA_TEMPLATE } from '../../theme/tokens';

const XP_PER_LEVEL = 500;

export default function MainBerandaPage() {
  const navigate = useNavigate();
  const siswa = ambilInfoSiswa();
  const tim = infoTim(siswa?.tim);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [kodeManual, setKodeManual] = useState('');

  const muat = useCallback(async () => {
    setError('');
    try {
      setData(await ambilBerandaSiswa());
    } catch (err) {
      setError(err.message || 'Gagal memuat beranda');
    }
  }, []);

  useEffect(() => {
    muat();
    const t = setInterval(muat, 10000); // sesi yang baru dimulai guru muncul sendiri
    return () => clearInterval(t);
  }, [muat]);

  const keluar = () => {
    hapusSesiSiswa();
    navigate('/main', { replace: true });
  };

  const gabungManual = (e) => {
    e.preventDefault();
    const kode = kodeManual.replace(/\D/g, '');
    if (kode.length === 6) navigate(`/main/room/${kode}`);
  };

  const stat = data?.statistik;
  const xpLevel = stat ? stat.xp % XP_PER_LEVEL : 0;

  return (
    <MainLayout
      judul="Beranda"
      kanan={
        <button type="button" onClick={keluar} className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm font-semibold cursor-pointer">
          Keluar
        </button>
      }
    >
      <section className="rounded-3xl p-5 space-y-3 shadow-lg" style={{ backgroundColor: tim.bg, color: tim.fg }}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-bold opacity-80">Halo,</p>
            <h2 className="text-2xl font-black leading-tight break-words">{siswa?.nama || 'Siswa'}</h2>
            <p className="text-sm font-semibold opacity-80">
              {siswa?.kelas} · NIS {siswa?.nis}
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-white/50 font-black text-sm shrink-0">
            {tim.ikon} Tim {tim.nama}
          </span>
        </div>
        {stat && (
          <div className="space-y-1.5">
            <div className="flex items-end justify-between font-black">
              <span className="text-lg">Level {stat.level}</span>
              <span className="text-sm tabular-nums">{stat.xp.toLocaleString('id-ID')} XP</span>
            </div>
            <div className="h-3 rounded-full bg-black/15 overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={XP_PER_LEVEL} aria-valuenow={xpLevel}>
              <div className="h-full rounded-full bg-black/45" style={{ width: `${(xpLevel / XP_PER_LEVEL) * 100}%` }} />
            </div>
            <p className="text-xs font-semibold opacity-80">
              {XP_PER_LEVEL - xpLevel} XP lagi ke level {stat.level + 1} · akurasi {stat.akurasi ?? '–'}%
            </p>
          </div>
        )}
      </section>

      {error && (
        <p role="alert" className="rounded-xl bg-rose-950/60 border border-rose-700 text-rose-200 px-4 py-2.5 font-semibold">{error}</p>
      )}

      <section className="space-y-2.5">
        <h3 className="font-extrabold text-indigo-300">🎯 Sesi yang sedang berlangsung</h3>
        {!data ? (
          <p className="text-slate-400" role="status">Memuat…</p>
        ) : data.sesi_berlangsung.length === 0 ? (
          <p className="rounded-2xl bg-slate-900 border border-slate-800 px-4 py-3 text-slate-400">
            Belum ada sesi. Tunggu guru memulai permainan.
          </p>
        ) : (
          data.sesi_berlangsung.map((s) => (
            <div key={s.id} className="rounded-2xl bg-slate-900 border-2 border-emerald-500/60 p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-black truncate">{s.nama}</p>
                <p className="text-sm text-slate-400">
                  {NAMA_TEMPLATE[s.template] || s.template} · room <span className="font-mono">{s.kode_room}</span>
                </p>
              </div>
              <Link
                to={`/main/room/${s.kode_room}`}
                className="px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black shrink-0"
              >
                Gabung
              </Link>
            </div>
          ))
        )}

        <form onSubmit={gabungManual} className="flex gap-2">
          <input
            value={kodeManual}
            onChange={(e) => setKodeManual(e.target.value.replace(/\D/g, '').slice(0, 6))}
            inputMode="numeric"
            placeholder="Kode room 6 angka"
            aria-label="Kode room"
            className="flex-1 min-w-0 rounded-xl bg-slate-900 border-2 border-slate-700 focus:border-indigo-400 outline-none px-4 py-3 text-lg font-mono tracking-widest"
          />
          <button
            type="submit"
            disabled={kodeManual.length !== 6}
            className="px-5 rounded-xl bg-indigo-600 hover:bg-indigo-500 font-black disabled:opacity-50 cursor-pointer"
          >
            Masuk
          </button>
        </form>
      </section>

      <section className="grid grid-cols-2 gap-3">
        <Link to="/main/latihan" className="rounded-2xl bg-slate-900 border border-slate-700 hover:border-indigo-400 p-4 space-y-1">
          <span className="text-3xl" aria-hidden="true">📚</span>
          <p className="font-black">Latihan</p>
          <p className="text-xs text-slate-400">{stat ? `${stat.jumlah_latihan} selesai` : 'Kerjakan mandiri'}</p>
        </Link>
        <Link to="/main/peringkat" className="rounded-2xl bg-slate-900 border border-slate-700 hover:border-indigo-400 p-4 space-y-1">
          <span className="text-3xl" aria-hidden="true">🏆</span>
          <p className="font-black">Peringkat</p>
          <p className="text-xs text-slate-400">Kelas & tim</p>
        </Link>
      </section>
    </MainLayout>
  );
}

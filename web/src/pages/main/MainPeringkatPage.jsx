import { useEffect, useState } from 'react';
import MainLayout from '../../layouts/MainLayout';
import { ambilPeringkatSiswa } from '../../services/api';
import { infoTim } from '../../theme/tokens';

export default function MainPeringkatPage() {
  const [periode, setPeriode] = useState('minggu');
  const [tab, setTab] = useState('siswa');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let batal = false;
    ambilPeringkatSiswa(periode)
      .then((d) => {
        if (!batal) {
          setData(d);
          setError('');
        }
      })
      .catch((err) => !batal && setError(err.message || 'Gagal memuat peringkat'));
    return () => {
      batal = true;
    };
  }, [periode]);

  const tombol = (aktif, onClick, label) => (
    <button
      type="button"
      aria-pressed={aktif}
      onClick={onClick}
      className={`flex-1 py-2 rounded-lg font-bold cursor-pointer ${aktif ? 'bg-indigo-600 text-white' : 'text-slate-300'}`}
    >
      {label}
    </button>
  );

  return (
    <MainLayout judul="Peringkat" kembaliKe="/main/beranda">
      <div className="flex gap-1 p-1 rounded-xl bg-slate-900 border border-slate-700">
        {tombol(periode === 'minggu', () => setPeriode('minggu'), 'Minggu ini')}
        {tombol(periode === 'semua', () => setPeriode('semua'), 'Semua')}
      </div>
      <div className="flex gap-1 p-1 rounded-xl bg-slate-900 border border-slate-700">
        {tombol(tab === 'siswa', () => setTab('siswa'), '🧑‍🎓 Siswa')}
        {tombol(tab === 'tim', () => setTab('tim'), '⚔️ Tim')}
      </div>

      {error && <p role="alert" className="rounded-xl bg-rose-950/60 border border-rose-700 text-rose-200 px-4 py-2.5 font-semibold">{error}</p>}
      {!data && !error && <p className="text-slate-400" role="status">Memuat…</p>}

      {data && tab === 'siswa' && (
        <ol className="space-y-1.5">
          {data.siswa.map((s) => {
            const t = infoTim(s.tim);
            return (
              <li
                key={s.siswa_id}
                className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 ${s.adalah_saya ? 'bg-indigo-900 border border-indigo-400' : 'bg-slate-900'}`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span className="w-8 font-black text-amber-300">{['🥇', '🥈', '🥉'][s.peringkat - 1] || `${s.peringkat}.`}</span>
                  <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: t.bg }} aria-label={`Tim ${t.nama}`} />
                  <span className="font-bold truncate">
                    {s.nama}
                    {s.adalah_saya ? ' (kamu)' : ''}
                  </span>
                </span>
                <span className="font-black tabular-nums text-emerald-300">{Number(s.poin).toLocaleString('id-ID')}</span>
              </li>
            );
          })}
        </ol>
      )}

      {data && tab === 'tim' && (
        <ol className="space-y-2">
          {data.tim.map((t, i) => (
            <li
              key={t.tim}
              className="flex items-center justify-between rounded-2xl px-4 py-3 font-black"
              style={{ backgroundColor: t.warna.bg, color: t.warna.fg }}
            >
              <span>
                #{i + 1} {infoTim(t.tim).ikon} {t.nama} <span className="font-semibold text-sm">· {t.anggota} siswa</span>
              </span>
              <span className="tabular-nums text-lg">{Number(t.poin).toLocaleString('id-ID')}</span>
            </li>
          ))}
        </ol>
      )}
    </MainLayout>
  );
}

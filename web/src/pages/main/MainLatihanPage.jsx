import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import MainLayout from '../../layouts/MainLayout';
import { ambilLatihanSiswa } from '../../services/api';

export default function MainLatihanPage() {
  const [daftar, setDaftar] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    ambilLatihanSiswa()
      .then(setDaftar)
      .catch((err) => setError(err.message || 'Gagal memuat latihan'));
  }, []);

  return (
    <MainLayout judul="Latihan" kembaliKe="/main/beranda">
      <p className="text-slate-400">Kerjakan kuis secara mandiri. Nilai terbaikmu disimpan.</p>
      {error && <p role="alert" className="rounded-xl bg-rose-950/60 border border-rose-700 text-rose-200 px-4 py-2.5 font-semibold">{error}</p>}
      {!daftar && !error && <p className="text-slate-400" role="status">Memuat…</p>}
      {daftar?.length === 0 && <p className="text-slate-400">Belum ada kuis latihan dari guru.</p>}
      <ul className="space-y-3">
        {daftar?.map((k) => (
          <li key={k.id}>
            <Link
              to={`/main/latihan/${k.id}`}
              className="block rounded-2xl bg-slate-900 border border-slate-700 hover:border-indigo-400 p-4 space-y-1"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="font-black leading-snug">{k.judul}</p>
                {k.skor_terbaik !== null && (
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-sm font-black shrink-0">
                    Terbaik {k.skor_terbaik}
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-400">
                {k.mapel} · {k.jumlah_soal} soal
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </MainLayout>
  );
}

import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ArenaLayout from '../../layouts/ArenaLayout';
import {
  ambilDaftarSesi,
  ambilInfoArena,
  ambilProfil,
  ambilTokenArena,
  hapusSesiArena,
  ubahSesi,
} from '../../services/api';
import { formatTanggal, NAMA_MODE, NAMA_TEMPLATE, urlSmartboard } from '../../theme/tokens';

export default function ArenaBerandaPage() {
  const navigate = useNavigate();
  const [namaGuru, setNamaGuru] = useState(() => ambilInfoArena()?.guru?.nama || 'Guru');
  const [sesiList, setSesiList] = useState([]);
  const [memuat, setMemuat] = useState(true);
  const [error, setError] = useState('');
  const [memulaiId, setMemulaiId] = useState(null);

  const muat = useCallback(async () => {
    setMemuat(true);
    setError('');
    try {
      const [semuaSesi, profil] = await Promise.all([
        ambilDaftarSesi(),
        ambilProfil().catch(() => null),
      ]);
      if (profil?.nama) setNamaGuru(profil.nama);

      const aktif = semuaSesi.filter(
        (s) => s.status === 'berlangsung' || s.status === 'terjadwal'
      );
      setSesiList(aktif);
    } catch (err) {
      setError(err.message || 'Gagal memuat daftar sesi');
    } finally {
      setMemuat(false);
    }
  }, []);

  useEffect(() => {
    muat();
  }, [muat]);

  const mainkan = async (s) => {
    setMemulaiId(s.id);
    setError('');
    try {
      const hasil =
        s.status === 'berlangsung' ? s : await ubahSesi(s.id, { status: 'berlangsung' });
      navigate(urlSmartboard(hasil));
    } catch (err) {
      setError(err.message || 'Gagal memulai sesi');
      setMemulaiId(null);
    }
  };

  const putuskan = () => {
    hapusSesiArena();
    navigate('/arena', { replace: true });
  };

  const tombolPutuskan = ambilTokenArena() ? (
    <button
      type="button"
      onClick={putuskan}
      className="px-3 py-1 rounded-lg bg-rose-900/70 hover:bg-rose-800 border border-rose-600/60 text-rose-100 text-sm font-semibold transition cursor-pointer"
    >
      Putuskan
    </button>
  ) : null;

  return (
    <ArenaLayout kembaliKe="/guru/sesi" aksiKanan={tombolPutuskan}>
      <div className="flex flex-col h-full min-h-0 gap-5">
        <div className="flex items-center justify-between gap-4 shrink-0">
          <div>
            <h1 className="text-4xl font-black text-white">Halo, {namaGuru} 👋</h1>
            <p className="text-[24px] text-slate-300">
              Pilih sesi yang berlangsung atau terjadwal untuk ditampilkan di smartboard
            </p>
          </div>
          <button
            type="button"
            onClick={muat}
            className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white text-[24px] font-bold transition cursor-pointer"
          >
            🔄 Segarkan
          </button>
        </div>

        {memuat ? (
          <div className="flex-1 grid place-items-center text-[28px] text-slate-300" role="status">
            Memuat…
          </div>
        ) : error ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center">
            <p className="text-[26px] text-rose-300 font-semibold">{error}</p>
            <button
              type="button"
              onClick={muat}
              className="px-6 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white text-[24px] font-bold cursor-pointer"
            >
              Coba lagi
            </button>
          </div>
        ) : sesiList.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center bg-slate-900/60 border border-slate-800 rounded-3xl p-8">
            <p className="text-[28px] text-slate-300 font-semibold">
              Belum ada sesi berlangsung atau terjadwal.
            </p>
            <p className="text-[24px] text-slate-400">
              Jadwalkan atau mulai sesi dari halaman web guru terlebih dahulu.
            </p>
          </div>
        ) : (
          <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-2 gap-4 pr-1 content-start">
            {sesiList.map((s) => {
              const sedangMulai = memulaiId === s.id;
              return (
                <div
                  key={s.id}
                  className="rounded-3xl bg-slate-900/90 border-2 border-slate-700 hover:border-indigo-400 p-6 flex flex-col justify-between gap-4 transition"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <span
                        className={`px-3 py-1 rounded-full text-[24px] font-bold ${
                          s.status === 'berlangsung'
                            ? 'bg-teal-500/20 text-teal-300 border border-teal-400/50'
                            : 'bg-indigo-500/20 text-indigo-300 border border-indigo-400/50'
                        }`}
                      >
                        {s.status === 'berlangsung' ? '🟢 Berlangsung' : '📅 Terjadwal'}
                      </span>
                      <span className="font-mono font-black text-[26px] text-amber-300 tracking-wider">
                        #{s.kode_room}
                      </span>
                    </div>

                    <h2 className="text-3xl font-black text-white leading-tight">{s.nama}</h2>
                    <p className="text-[24px] text-slate-300">
                      {s.kuis_judul} · {s.kelas_nama}
                    </p>
                    <p className="text-[24px] text-slate-400">
                      {NAMA_TEMPLATE[s.template] || s.template} ·{' '}
                      {NAMA_MODE[s.mode] || s.mode} · {s.jumlah_soal ?? 0} soal
                    </p>
                    {s.jadwal && (
                      <p className="text-[24px] text-indigo-300">{formatTanggal(s.jadwal)}</p>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={sedangMulai}
                    onClick={() => mainkan(s)}
                    className="w-full py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[26px] font-black transition cursor-pointer disabled:opacity-50"
                  >
                    {sedangMulai ? 'Memulai…' : '▶ Mainkan'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </ArenaLayout>
  );
}

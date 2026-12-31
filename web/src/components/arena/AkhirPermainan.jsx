import { Link, useNavigate } from 'react-router-dom';
import Podium from './Podium';
import { infoTim } from '../../theme/tokens';

// Podium + status penyimpanan hasil (game:end) untuk Speed Clash & Rebut Sawah
export default function AkhirPermainan({ arena, sesi, sawah = false }) {
  const navigate = useNavigate();
  const hasil = arena.hasilAkhir;
  const menyimpan = arena.fase === 'menyimpan' || !hasil;

  const klasemen = (hasil?.skorAkhir.tim || []).map((t) => ({
    tim: t.tim,
    nilai: t.poin,
    ket: sawah ? `${t.jumlahPetak || 0} petak` : undefined,
  }));
  const judul = sawah
    ? `Pemenang Rebut Sawah · ${infoTim(klasemen[0]?.tim).nama}`
    : `Podium · ${sesi.nama}`;

  return (
    <div className="flex-1 flex flex-col justify-between gap-4 min-h-0">
      <div className="flex-1 min-h-0">
        {menyimpan ? (
          <div className="h-full grid place-items-center text-[28px] text-amber-300 font-bold" role="status">
            ⏳ Menyimpan hasil ke server…
          </div>
        ) : (
          <Podium peserta={hasil.skorAkhir.pemain} klasemenTim={klasemen.length ? klasemen : null} judul={judul} />
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-800 shrink-0">
        <div className="flex items-center gap-3">
          {hasil?.tersimpan && <span className="text-[24px] text-emerald-300 font-bold">✅ {hasil.pesan}</span>}
          {hasil && !hasil.tersimpan && (
            <>
              <span className="text-[24px] text-rose-300 font-bold">⚠️ {hasil.pesan}</span>
              <button
                type="button"
                onClick={arena.lanjut}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-[24px] font-bold cursor-pointer"
              >
                Coba simpan lagi
              </button>
            </>
          )}
        </div>

        <div className="flex items-center gap-3">
          <Link
            to={`/guru/laporan?sesi=${sesi.id}`}
            className="px-6 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white text-[24px] font-bold transition"
          >
            📊 Lihat laporan
          </Link>
          <button
            type="button"
            onClick={() => navigate('/arena/beranda')}
            className="px-6 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white text-[24px] font-bold transition cursor-pointer"
          >
            Kembali ke beranda arena
          </button>
        </div>
      </div>
    </div>
  );
}

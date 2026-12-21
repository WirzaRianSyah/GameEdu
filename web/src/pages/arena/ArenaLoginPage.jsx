import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ArenaLayout from '../../layouts/ArenaLayout';
import RoomCode from '../../components/arena/RoomCode';
import {
  ambilTokenGuru,
  cekPairing,
  pairingSmartboard,
  simpanSesiArena,
} from '../../services/api';

// Huruf + angka tanpa yang mirip (0/O, 1/I) agar kode mudah dibaca di layar kelas
const KARAKTER = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function buatKodePairing() {
  const bagian = () => {
    let hasil = '';
    for (let i = 0; i < 3; i++) {
      hasil += KARAKTER[Math.floor(Math.random() * KARAKTER.length)];
    }
    return hasil;
  };
  return `${bagian()}-${bagian()}`;
}

export default function ArenaLoginPage() {
  const navigate = useNavigate();
  const [kode, setKode] = useState(buatKodePairing);
  const [terhubungGuru, setTerhubungGuru] = useState('');
  const [memproses, setMemproses] = useState(false);
  const [error, setError] = useState('');

  const tokenGuruAda = Boolean(ambilTokenGuru());

  // Polling setiap 3 detik ke GET /api/auth/pairing/:kode sampai guru menghubungkan kodenya
  useEffect(() => {
    if (terhubungGuru) return;
    let aktif = true;

    const periksa = async () => {
      try {
        const res = await cekPairing(kode);
        if (!aktif || !res?.token) return;
        simpanSesiArena(res.token, { smartboard: res.smartboard, guru: res.guru });
        setTerhubungGuru(res.guru?.nama || 'Guru');
      } catch {
        // 404 berarti kode belum dihubungkan guru; tunggu siklus polling berikutnya
      }
    };

    const interval = setInterval(periksa, 3000);
    return () => {
      aktif = false;
      clearInterval(interval);
    };
  }, [kode, terhubungGuru]);

  // Arahkan otomatis ke beranda arena setelah terhubung
  useEffect(() => {
    if (!terhubungGuru) return;
    const t = setTimeout(() => {
      navigate('/arena/beranda', { replace: true });
    }, 1000);
    return () => clearTimeout(t);
  }, [terhubungGuru, navigate]);

  const pakaiAkunGuru = useCallback(async () => {
    const tokenGuru = ambilTokenGuru();
    if (!tokenGuru) return;
    setMemproses(true);
    setError('');
    try {
      await pairingSmartboard(
        { kode_pairing: kode, nama: 'Smartboard Browser' },
        tokenGuru
      );
      const res = await cekPairing(kode);
      simpanSesiArena(res.token, { smartboard: res.smartboard, guru: res.guru });
      setTerhubungGuru(res.guru?.nama || 'Guru');
    } catch (err) {
      setError(err.message || 'Gagal menghubungkan smartboard dengan akun guru');
    } finally {
      setMemproses(false);
    }
  }, [kode]);

  const gantiKodeBaru = () => {
    setError('');
    setKode(buatKodePairing());
  };

  return (
    <ArenaLayout kembaliKe="/guru/dashboard">
      <div className="flex-1 flex flex-col items-center justify-center text-center gap-6 px-4">
        {terhubungGuru ? (
          <div className="rounded-3xl bg-emerald-950/70 border-2 border-emerald-400 px-10 py-8 space-y-3">
            <div className="text-5xl">✅</div>
            <h1 className="text-4xl font-black text-white">
              Terhubung dengan {terhubungGuru}
            </h1>
            <p className="text-[24px] text-emerald-200">Membuka beranda smartboard…</p>
          </div>
        ) : (
          <>
            <div className="space-y-2 max-w-3xl">
              <h1 className="text-4xl font-black text-white">Hubungkan Smartboard</h1>
              <p className="text-[24px] text-slate-300">
                Masukkan kode ini di menu <b className="text-indigo-300">Pengaturan</b> web guru
              </p>
            </div>

            <RoomCode kode={kode} label="Kode Pairing" besar />

            <p className="text-[24px] text-slate-400">
              Menunggu konfirmasi dari web guru… (memeriksa otomatis setiap 3 detik)
            </p>

            {error && (
              <div
                role="alert"
                className="px-6 py-3 rounded-xl bg-rose-950/80 border border-rose-500 text-rose-200 text-[24px]"
              >
                {error}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
              <button
                type="button"
                onClick={gantiKodeBaru}
                disabled={memproses}
                className="px-6 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white text-[24px] font-bold transition cursor-pointer disabled:opacity-50"
              >
                🔄 Buat kode baru
              </button>

              {tokenGuruAda && (
                <button
                  type="button"
                  onClick={pakaiAkunGuru}
                  disabled={memproses}
                  className="px-6 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white text-[24px] font-bold transition cursor-pointer shadow-lg disabled:opacity-50"
                >
                  {memproses ? 'Menghubungkan…' : '👤 Pakai akun guru di browser ini'}
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </ArenaLayout>
  );
}

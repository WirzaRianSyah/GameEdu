import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import MainLayout from '../../layouts/MainLayout';
import TombolOpsi from '../../components/main/TombolOpsi';
import { hasilLatihanSiswa, jawabLatihanSiswa, mulaiLatihanSiswa } from '../../services/api';

const PILIHAN_YAKIN = [
  ['ragu', '🤔 Ragu'],
  ['cukup', '🙂 Cukup yakin'],
  ['yakin', '💪 Yakin'],
];

export default function MainLatihanKerjaPage() {
  const { kuisId } = useParams();
  const [data, setData] = useState(null); // { percobaan_id, soal }
  const [error, setError] = useState('');
  const [idx, setIdx] = useState(0);
  const [opsiId, setOpsiId] = useState(null);
  const [isian, setIsian] = useState('');
  const [yakin, setYakin] = useState('');
  const [hasilSoal, setHasilSoal] = useState(null);
  const [memproses, setMemproses] = useState(false);
  const [hasilAkhir, setHasilAkhir] = useState(null);
  const mulaiSoalRef = useRef(0);
  const sudahMulaiRef = useRef(null);

  useEffect(() => {
    // Cegah dua percobaan dibuat sekaligus (efek dijalankan dua kali di StrictMode)
    if (sudahMulaiRef.current === kuisId) return;
    sudahMulaiRef.current = kuisId;
    mulaiLatihanSiswa(kuisId)
      .then((d) => {
        setData(d);
        mulaiSoalRef.current = Date.now();
      })
      .catch((err) => setError(err.message || 'Gagal memulai latihan'));
  }, [kuisId]);

  const soal = data?.soal[idx];
  const adaJawaban = soal?.tipe === 'isian' ? isian.trim() !== '' : opsiId !== null;

  const periksa = async () => {
    if (!adaJawaban || !yakin || memproses) return;
    setMemproses(true);
    setError('');
    try {
      const h = await jawabLatihanSiswa(data.percobaan_id, {
        soalId: soal.id,
        ...(soal.tipe === 'isian' ? { isian: isian.trim() } : { opsiId }),
        yakin,
        waktuMs: Date.now() - mulaiSoalRef.current,
      });
      setHasilSoal(h);
    } catch (err) {
      setError(err.message || 'Gagal memeriksa jawaban');
    } finally {
      setMemproses(false);
    }
  };

  const berikutnya = async () => {
    if (idx + 1 < data.soal.length) {
      setIdx(idx + 1);
      setOpsiId(null);
      setIsian('');
      setYakin('');
      setHasilSoal(null);
      mulaiSoalRef.current = Date.now();
      return;
    }
    setMemproses(true);
    try {
      setHasilAkhir(await hasilLatihanSiswa(data.percobaan_id));
    } catch (err) {
      setError(err.message || 'Gagal mengambil hasil');
    } finally {
      setMemproses(false);
    }
  };

  if (hasilAkhir) {
    return (
      <MainLayout judul="Hasil latihan" kembaliKe="/main/latihan">
        <div className="rounded-3xl bg-indigo-950/60 border-2 border-indigo-400 p-6 text-center space-y-1">
          <p className="text-slate-300 font-semibold">Nilai kamu</p>
          <p className="text-6xl font-black text-amber-300 tabular-nums">{hasilAkhir.nilai}</p>
          <p className="text-slate-300">
            {hasilAkhir.jumlah_benar} dari {hasilAkhir.jumlah_soal} soal benar
          </p>
        </div>

        <section className="rounded-2xl bg-slate-900 border border-slate-700 p-4 space-y-3">
          <h2 className="font-extrabold text-indigo-300">Akurasi per level Bloom</h2>
          {hasilAkhir.bloom.map((b) => (
            <div key={b.bloom} className="space-y-1">
              <div className="flex justify-between text-sm font-bold">
                <span>{b.bloom}</span>
                <span className="tabular-nums">{b.persen_benar}%</span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full ${b.persen_benar >= 70 ? 'bg-emerald-400' : b.persen_benar >= 40 ? 'bg-amber-400' : 'bg-rose-400'}`}
                  style={{ width: `${b.persen_benar}%` }}
                />
              </div>
            </div>
          ))}
        </section>

        <section className="rounded-2xl bg-slate-900 border border-slate-700 p-4 space-y-2">
          <h2 className="font-extrabold text-indigo-300">Nomor yang salah</h2>
          {hasilAkhir.nomor_salah.length === 0 ? (
            <p className="text-emerald-300 font-bold">Semua benar! 🎉</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {hasilAkhir.nomor_salah.map((n) => (
                <span key={n} className="w-10 h-10 grid place-items-center rounded-xl bg-rose-900/70 border border-rose-500 font-black">
                  {n}
                </span>
              ))}
            </div>
          )}
          {hasilAkhir.yakin_tapi_salah > 0 && (
            <p className="text-sm text-amber-200">
              ⚠️ {hasilAkhir.yakin_tapi_salah} soal kamu jawab "Yakin" tetapi salah — pelajari lagi pembahasannya.
            </p>
          )}
        </section>

        <Link to="/main/latihan" className="block text-center py-3.5 rounded-2xl bg-indigo-600 font-black">
          Kembali ke daftar latihan
        </Link>
      </MainLayout>
    );
  }

  return (
    <MainLayout judul="Latihan" kembaliKe="/main/latihan">
      {error && <p role="alert" className="rounded-xl bg-rose-950/60 border border-rose-700 text-rose-200 px-4 py-2.5 font-semibold">{error}</p>}
      {!data && !error && <p className="text-slate-400" role="status">Menyiapkan soal…</p>}

      {soal && (
        <>
          <div className="flex items-center justify-between gap-2">
            <span className="px-3 py-1 rounded-lg bg-indigo-600 font-black">
              Soal {idx + 1}/{data.soal.length}
            </span>
            <span className="text-sm font-bold text-slate-400">
              {soal.bloom} · {soal.kesulitan}
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
            <div className="h-full bg-indigo-400" style={{ width: `${((idx + (hasilSoal ? 1 : 0)) / data.soal.length) * 100}%` }} />
          </div>

          <p className="text-xl font-bold leading-snug">{soal.teks}</p>

          {soal.tipe === 'isian' ? (
            <input
              value={isian}
              onChange={(e) => setIsian(e.target.value)}
              disabled={Boolean(hasilSoal)}
              placeholder="Ketik jawabanmu"
              aria-label="Jawaban isian"
              className="w-full rounded-2xl bg-slate-900 border-2 border-indigo-400 outline-none px-4 py-4 text-xl font-bold disabled:opacity-70"
            />
          ) : (
            <div className="grid gap-2.5">
              {soal.opsi.map((o) => (
                <TombolOpsi
                  key={o.id}
                  huruf={o.huruf}
                  teks={o.teks}
                  besar={false}
                  dipilih={opsiId === o.id}
                  disabled={Boolean(hasilSoal)}
                  onClick={() => setOpsiId(o.id)}
                />
              ))}
            </div>
          )}

          {!hasilSoal ? (
            <>
              <fieldset className="space-y-2">
                <legend className="font-bold text-slate-300 mb-1">Seberapa yakin kamu?</legend>
                <div className="grid grid-cols-3 gap-2">
                  {PILIHAN_YAKIN.map(([kode, label]) => (
                    <button
                      key={kode}
                      type="button"
                      aria-pressed={yakin === kode}
                      onClick={() => setYakin(kode)}
                      className={`py-3 rounded-xl border-2 text-sm font-black cursor-pointer ${
                        yakin === kode ? 'bg-indigo-600 border-white' : 'bg-slate-900 border-slate-700'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </fieldset>
              <button
                type="button"
                onClick={periksa}
                disabled={!adaJawaban || !yakin || memproses}
                className="w-full py-4 rounded-2xl bg-emerald-500 text-slate-950 text-xl font-black disabled:opacity-50 cursor-pointer"
              >
                {memproses ? 'Memeriksa…' : !adaJawaban ? 'Pilih jawaban dulu' : !yakin ? 'Pilih tingkat yakin' : 'Periksa jawaban'}
              </button>
            </>
          ) : (
            <>
              <div className={`rounded-2xl border-2 p-4 space-y-1 ${hasilSoal.benar ? 'bg-emerald-900/60 border-emerald-400' : 'bg-rose-950/60 border-rose-500'}`}>
                <p className="text-2xl font-black">{hasilSoal.benar ? '✅ Benar!' : '❌ Salah'}</p>
                <p>
                  Jawaban benar: <b>{hasilSoal.kunci}</b>
                </p>
              </div>
              {hasilSoal.pembahasan && (
                <div className="rounded-2xl bg-slate-900 border border-slate-700 p-4">
                  <p className="font-bold text-amber-300 mb-1">💡 Pembahasan</p>
                  <p className="text-slate-200">{hasilSoal.pembahasan}</p>
                </div>
              )}
              <button
                type="button"
                onClick={berikutnya}
                disabled={memproses}
                className="w-full py-4 rounded-2xl bg-indigo-600 text-xl font-black cursor-pointer disabled:opacity-60"
              >
                {idx + 1 < data.soal.length ? 'Soal berikutnya →' : 'Lihat hasil'}
              </button>
            </>
          )}
        </>
      )}
    </MainLayout>
  );
}

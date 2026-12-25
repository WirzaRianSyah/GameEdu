import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ArenaLayout from '../../layouts/ArenaLayout';
import RoomCode from '../../components/arena/RoomCode';
import Timer from '../../components/arena/Timer';
import OptionTile from '../../components/arena/OptionTile';
import Leaderboard from '../../components/arena/Leaderboard';
import TeamBadge from '../../components/arena/TeamBadge';
import Podium from '../../components/arena/Podium';
import {
  ambilKuis,
  ambilSesiByKode,
  ambilSiswaKelas,
  simpanHasil,
  ubahSesi,
} from '../../services/api';
import { hitungPoinSpeedClash, useSimulasiJawaban } from '../../hooks/useSimulasiJawaban';
import { infoTim, NAMA_MODE } from '../../theme/tokens';

export default function SpeedClashPage() {
  const { kodeRoom } = useParams();
  const navigate = useNavigate();
  const { ambilUntukSoal, resetSimulasi } = useSimulasiJawaban();

  const [sesi, setSesi] = useState(null);
  const [daftarSoal, setDaftarSoal] = useState([]);
  const [peserta, setPeserta] = useState([]);
  const [memuat, setMemuat] = useState(true);
  const [error, setError] = useState('');

  // Fase permainan: lobi | soal | buka_jawaban | podium
  const [fase, setFase] = useState('lobi');
  const [jumlahLobi, setJumlahLobi] = useState(0);
  const [idxSoal, setIdxSoal] = useState(0);
  const [sisaDetik, setSisaDetik] = useState(0);
  const [sudahJawab, setSudahJawab] = useState(0);
  const [hasilSoalIni, setHasilSoalIni] = useState([]);
  const [bannerRevival, setBannerRevival] = useState(false);

  // Status penyimpanan hasil ke server saat podium
  const [statusSimpan, setStatusSimpan] = useState('idle'); // idle | menyimpan | tersimpan | gagal
  const [errorSimpan, setErrorSimpan] = useState('');

  const semuaJawabanRef = useRef([]);
  const sudahRekamSoalRef = useRef(-1);

  const muat = useCallback(async () => {
    setMemuat(true);
    setError('');
    try {
      const s = await ambilSesiByKode(kodeRoom);
      const [kuis, siswa] = await Promise.all([
        ambilKuis(s.kuis_id),
        ambilSiswaKelas(s.kelas_id),
      ]);
      setSesi(s);
      setDaftarSoal(kuis.soal || []);
      setPeserta(
        siswa.map((sw) => ({
          siswa_id: sw.id,
          nama: sw.nama,
          nis: sw.nis,
          tim: sw.tim_default,
          poin: 0,
          tereliminasi: false,
        }))
      );
      setJumlahLobi(0);
      setFase('lobi');
      setIdxSoal(0);
      setBannerRevival(false);
      semuaJawabanRef.current = [];
      sudahRekamSoalRef.current = -1;
      resetSimulasi();
    } catch (err) {
      setError(err.message || 'Gagal memuat sesi Speed Clash');
    } finally {
      setMemuat(false);
    }
  }, [kodeRoom, resetSimulasi]);

  useEffect(() => {
    muat();
  }, [muat]);

  // Animasi pemain bergabung satu per satu di lobi
  useEffect(() => {
    if (fase !== 'lobi' || peserta.length === 0) return;
    if (jumlahLobi >= peserta.length) return;
    const t = setTimeout(() => {
      setJumlahLobi((n) => Math.min(peserta.length, n + 1));
    }, 320);
    return () => clearTimeout(t);
  }, [fase, jumlahLobi, peserta.length]);

  const soalAktif = daftarSoal[idxSoal] || null;
  const modeArena = sesi?.mode === 'arena';

  const pesertaAktif = useMemo(
    () => (modeArena ? peserta.filter((p) => !p.tereliminasi) : peserta),
    [peserta, modeArena]
  );

  // Hitung mundur timer saat fase 'soal'
  useEffect(() => {
    if (fase !== 'soal' || !soalAktif) return;
    const durasi = Number(soalAktif.durasi_detik || 30);
    setSisaDetik(durasi);

    const interval = setInterval(() => {
      setSisaDetik((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearInterval(interval);
  }, [fase, soalAktif]);

  // Perbarui jumlah siswa yang sudah menjawab seiring berjalannya waktu soal
  useEffect(() => {
    if (fase !== 'soal' || !soalAktif) return;
    const durasi = Number(soalAktif.durasi_detik || 30);
    const simulasi = ambilUntukSoal(soalAktif, pesertaAktif);
    const terlewatiMs = Math.max(0, (durasi - sisaDetik) * 1000);
    setSudahJawab(simulasi.filter((j) => j.waktu_ms <= terlewatiMs).length);
  }, [fase, soalAktif, sisaDetik, pesertaAktif, ambilUntukSoal]);

  const bukaJawaban = useCallback(() => {
    if (fase !== 'soal' || !soalAktif) return;
    if (sudahRekamSoalRef.current === idxSoal) {
      setFase('buka_jawaban');
      return;
    }
    sudahRekamSoalRef.current = idxSoal;

    const simulasi = ambilUntukSoal(soalAktif, pesertaAktif);
    setHasilSoalIni(simulasi);
    setSudahJawab(simulasi.length);

    const petaJawab = new Map(simulasi.map((j) => [j.siswa_id, j]));
    const jawabanUntukServer = simulasi.map(({ siswa_id, soal_id, opsi_id, isian, waktu_ms, yakin }) => ({
      siswa_id,
      soal_id,
      opsi_id,
      isian,
      waktu_ms,
      yakin,
    }));
    semuaJawabanRef.current = [...semuaJawabanRef.current, ...jawabanUntukServer];

    setPeserta((prev) =>
      prev.map((p) => {
        const j = petaJawab.get(p.siswa_id);
        if (!j) {
          // Tidak menjawab saat masih aktif di mode arena -> tereliminasi
          return modeArena && !p.tereliminasi ? { ...p, tereliminasi: true } : p;
        }
        const tambahPoin = hitungPoinSpeedClash({
          benar: j.benar,
          waktuMs: j.waktu_ms,
          durasiDetik: soalAktif.durasi_detik,
        });
        const tereliminasi = modeArena ? !j.benar : false;
        return {
          ...p,
          poin: Number(p.poin || 0) + tambahPoin,
          tereliminasi,
        };
      })
    );

    setFase('buka_jawaban');
  }, [fase, soalAktif, idxSoal, pesertaAktif, modeArena, ambilUntukSoal]);

  // Otomatis buka jawaban ketika timer menyentuh 0
  useEffect(() => {
    if (fase === 'soal' && soalAktif && sisaDetik === 0 && sudahJawab >= 0) {
      // Beri jeda singkat hanya jika sisaDetik baru turun ke 0 (bukan nilai awal)
      const t = setTimeout(() => {
        bukaJawaban();
      }, 300);
      return () => clearTimeout(t);
    }
  }, [fase, soalAktif, sisaDetik, sudahJawab, bukaJawaban]);

  const mulaiSoalKe = useCallback(
    (indeksBaru) => {
      const soalBaru = daftarSoal[indeksBaru];
      if (!soalBaru) return;

      // Mode arena: setiap 3 soal (soal ke-3, 6, 9, ...) ada revival menghidupkan kembali semua siswa
      const nomorBaru = indeksBaru + 1;
      const isRevival = modeArena && nomorBaru % 3 === 0;
      if (isRevival) {
        setPeserta((prev) => prev.map((p) => ({ ...p, tereliminasi: false })));
      }
      setBannerRevival(isRevival);
      setSudahJawab(0);
      setHasilSoalIni([]);
      setIdxSoal(indeksBaru);
      setSisaDetik(Number(soalBaru.durasi_detik || 30));
      setFase('soal');
    },
    [daftarSoal, modeArena]
  );

  const simpanHasilKeServer = useCallback(
    async (pesertaAkhir) => {
      if (!sesi) return;
      setStatusSimpan('menyimpan');
      setErrorSimpan('');
      try {
        await simpanHasil(sesi.id, {
          peserta: pesertaAkhir.map((p) => ({
            siswa_id: p.siswa_id,
            tim: p.tim,
            tereliminasi: p.tereliminasi,
          })),
          jawaban: semuaJawabanRef.current,
        });
        if (sesi.status !== 'selesai') {
          const terbaru = await ubahSesi(sesi.id, { status: 'selesai' });
          setSesi(terbaru);
        }
        setStatusSimpan('tersimpan');
      } catch (err) {
        setStatusSimpan('gagal');
        setErrorSimpan(err.message || 'Gagal menyimpan hasil sesi');
      }
    },
    [sesi]
  );

  const lanjutBerikutnya = useCallback(() => {
    if (fase === 'lobi') {
      if (daftarSoal.length === 0) return;
      mulaiSoalKe(0);
      return;
    }
    if (fase === 'soal') {
      bukaJawaban();
      return;
    }
    if (fase === 'buka_jawaban') {
      if (idxSoal + 1 < daftarSoal.length) {
        mulaiSoalKe(idxSoal + 1);
      } else {
        setFase('podium');
        simpanHasilKeServer(peserta);
      }
    }
  }, [fase, daftarSoal.length, idxSoal, mulaiSoalKe, bukaJawaban, simpanHasilKeServer, peserta]);

  // Pintasan keyboard: Spasi = lanjut / buka jawaban
  useEffect(() => {
    const saatTombol = (e) => {
      if (e.code !== 'Space') return;
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (fase === 'podium' || memuat || error) return;
      e.preventDefault();
      lanjutBerikutnya();
    };
    window.addEventListener('keydown', saatTombol);
    return () => window.removeEventListener('keydown', saatTombol);
  }, [fase, memuat, error, lanjutBerikutnya]);

  const pemilihPerOpsi = useMemo(() => {
    const peta = new Map();
    hasilSoalIni.forEach((j) => {
      if (j.opsi_id) {
        peta.set(j.opsi_id, (peta.get(j.opsi_id) || 0) + 1);
      }
    });
    return peta;
  }, [hasilSoalIni]);

  if (memuat || error) {
    return (
      <ArenaLayout>
        <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center">
          {memuat ? (
            <p className="text-[28px] text-slate-300" role="status">
              Memuat sesi Speed Clash…
            </p>
          ) : (
            <>
              <p className="text-[28px] text-rose-300 font-bold">{error}</p>
              <button
                type="button"
                onClick={muat}
                className="px-6 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white text-[24px] font-bold cursor-pointer"
              >
                Coba lagi
              </button>
            </>
          )}
        </div>
      </ArenaLayout>
    );
  }

  const kunciIsian = soalAktif?.opsi?.find((o) => o.is_kunci)?.teks || '';
  const jumlahBenarSoalIni = hasilSoalIni.filter((j) => j.benar).length;

  return (
    <ArenaLayout>
      {/* FASE LOBI */}
      {fase === 'lobi' && (
        <div className="flex-1 flex flex-col justify-between gap-5 min-h-0">
          <div className="flex items-center justify-between gap-6">
            <div>
              <span className="inline-block px-4 py-1 rounded-full bg-orange-500/20 border border-orange-400/50 text-orange-200 text-[24px] font-bold mb-2">
                ⚡ Speed Clash · Mode {NAMA_MODE[sesi.mode] || sesi.mode}
              </span>
              <h1 className="text-4xl font-black text-white">{sesi.nama}</h1>
              <p className="text-[24px] text-slate-300 mt-1">
                {sesi.kuis_judul} · {sesi.kelas_nama} · {daftarSoal.length} soal
              </p>
            </div>
            <RoomCode kode={sesi.kode_room} besar />
          </div>

          <div className="flex-1 min-h-0 bg-slate-900/80 border border-slate-700 rounded-3xl p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[26px] font-extrabold text-indigo-300">
                👥 Pemain Bergabung ({jumlahLobi} / {peserta.length})
              </h2>
              <span className="text-[24px] text-slate-400">Tekan Spasi untuk mulai</span>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-3 gap-3 content-start">
              {peserta.slice(0, jumlahLobi).map((p) => {
                const t = infoTim(p.tim);
                return (
                  <div
                    key={p.siswa_id}
                    className="rounded-xl bg-slate-800 border border-slate-700 px-4 py-2.5 flex items-center justify-between gap-2 transition-all duration-300"
                  >
                    <span className="text-[24px] font-bold text-white truncate">{p.nama}</span>
                    <span
                      className="px-2.5 py-0.5 rounded-full text-[24px] font-bold shrink-0"
                      style={{ backgroundColor: t.bg, color: t.fg }}
                    >
                      {t.nama}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={daftarSoal.length === 0}
              onClick={lanjutBerikutnya}
              className="px-8 py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[28px] font-black transition cursor-pointer shadow-xl disabled:opacity-50"
            >
              ▶ Mulai permainan (Spasi)
            </button>
          </div>
        </div>
      )}

      {/* FASE SOAL & BUKA JAWABAN */}
      {(fase === 'soal' || fase === 'buka_jawaban') && soalAktif && (
        <div className="flex-1 flex flex-col justify-between gap-4 min-h-0">
          {/* Header soal */}
          <div className="flex items-center justify-between gap-4 shrink-0">
            <div className="flex flex-wrap items-center gap-3">
              <span className="px-4 py-1.5 rounded-xl bg-indigo-600 text-white text-[24px] font-black">
                Soal {idxSoal + 1} / {daftarSoal.length}
              </span>
              <span className="px-4 py-1.5 rounded-xl bg-slate-800 border border-slate-700 text-indigo-200 text-[24px] font-bold">
                {soalAktif.bloom} · {soalAktif.kesulitan}
              </span>
              {bannerRevival && (
                <span className="px-4 py-1.5 rounded-xl bg-amber-400 text-slate-950 text-[24px] font-black animate-pulse">
                  🔥 REVIVAL! Semua siswa aktif kembali
                </span>
              )}
            </div>

            <div className="flex items-center gap-5">
              <div className="text-right">
                <div className="text-[24px] font-extrabold text-teal-300 tabular-nums">
                  {sudahJawab} /{' '}
                  {fase === 'buka_jawaban' ? hasilSoalIni.length : pesertaAktif.length} sudah menjawab
                </div>
                {fase === 'buka_jawaban' && (
                  <div className="text-[24px] font-bold text-emerald-300">
                    ✓ {jumlahBenarSoalIni} siswa menjawab benar
                  </div>
                )}
              </div>
              {fase === 'soal' && (
                <Timer durasiDetik={soalAktif.durasi_detik} sisaDetik={sisaDetik} />
              )}
            </div>
          </div>

          {/* Teks soal */}
          <div className="rounded-3xl bg-slate-900/90 border border-slate-700 px-7 py-5 shrink-0">
            <p className="text-3xl font-black text-white leading-snug">{soalAktif.teks}</p>
          </div>

          {/* Area Pilihan / Isian / Leaderboard */}
          {fase === 'soal' ? (
            <div className="flex-1 min-h-0 flex flex-col justify-center">
              {soalAktif.tipe === 'isian' ? (
                <div className="rounded-3xl bg-indigo-950/70 border-2 border-indigo-400/60 p-10 text-center space-y-2">
                  <div className="text-5xl">📱</div>
                  <p className="text-3xl font-black text-white">Jawab di HP</p>
                  <p className="text-[24px] text-indigo-200">
                    Siswa mengetik jawaban singkat di perangkat masing-masing
                  </p>
                </div>
              ) : (
                <div
                  className={`grid gap-4 h-full max-h-[300px] ${
                    soalAktif.tipe === 'bs' ? 'grid-cols-2' : 'grid-cols-2 grid-rows-2'
                  }`}
                >
                  {(soalAktif.opsi || []).map((o) => (
                    <OptionTile key={o.id} huruf={o.huruf} teks={o.teks} terungkap={false} />
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="flex-1 min-h-0 grid grid-cols-12 gap-4">
              {/* Kiri: jawaban benar + pembahasan */}
              <div className="col-span-5 flex flex-col gap-3 min-h-0">
                {soalAktif.tipe === 'isian' ? (
                  <div className="rounded-2xl bg-emerald-900/60 border-2 border-emerald-400 p-5 space-y-2">
                    <span className="text-[24px] font-bold text-emerald-200">Jawaban Benar:</span>
                    <div className="text-4xl font-black text-white">{kunciIsian}</div>
                  </div>
                ) : (
                  <div className="space-y-2 overflow-y-auto overflow-x-hidden p-1">
                    {(soalAktif.opsi || []).map((o) => (
                      <OptionTile
                        key={o.id}
                        huruf={o.huruf}
                        teks={o.teks}
                        terungkap
                        padat
                        isKunci={Boolean(o.is_kunci)}
                        jumlahPemilih={pemilihPerOpsi.get(o.id) || 0}
                        totalPemilih={hasilSoalIni.length}
                      />
                    ))}
                  </div>
                )}

                {soalAktif.pembahasan && (
                  <div className="rounded-2xl bg-slate-900 border border-slate-700 p-4 overflow-y-auto">
                    <div className="text-[24px] font-bold text-amber-300 mb-1">💡 Pembahasan</div>
                    <p className="text-[24px] text-slate-200 leading-snug">{soalAktif.pembahasan}</p>
                  </div>
                )}
              </div>

              {/* Kanan: Leaderboard 5 besar + tim */}
              <div className="col-span-7 min-h-0">
                <Leaderboard peserta={peserta} modeArena={modeArena} />
              </div>
            </div>
          )}

          {/* Tombol aksi bawah */}
          <div className="flex items-center justify-between gap-4 shrink-0">
            <div className="flex items-center gap-2">
              {['A', 'B', 'C', 'D'].map((k) => (
                <TeamBadge key={k} tim={k} ukuran="kecil" />
              ))}
            </div>

            {fase === 'soal' ? (
              <button
                type="button"
                onClick={bukaJawaban}
                className="px-7 py-3.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[26px] font-black transition cursor-pointer"
              >
                👁️ Buka jawaban (Spasi)
              </button>
            ) : (
              <button
                type="button"
                onClick={lanjutBerikutnya}
                className="px-7 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[26px] font-black transition cursor-pointer"
              >
                {idxSoal + 1 < daftarSoal.length
                  ? 'Soal berikutnya (Spasi) →'
                  : '🏆 Lihat podium (Spasi)'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* FASE PODIUM */}
      {fase === 'podium' && (
        <div className="flex-1 flex flex-col justify-between gap-4 min-h-0">
          <div className="flex-1 min-h-0">
            <Podium peserta={peserta} judul={`Podium · ${sesi.nama}`} />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-800 shrink-0">
            <div className="flex items-center gap-3">
              {statusSimpan === 'menyimpan' && (
                <span className="text-[24px] text-amber-300 font-bold">
                  ⏳ Menyimpan hasil ke server…
                </span>
              )}
              {statusSimpan === 'tersimpan' && (
                <span className="text-[24px] text-emerald-300 font-bold">
                  ✅ Hasil tersimpan ke server
                </span>
              )}
              {statusSimpan === 'gagal' && (
                <div className="flex items-center gap-3">
                  <span className="text-[24px] text-rose-300 font-bold">⚠️ {errorSimpan}</span>
                  <button
                    type="button"
                    onClick={() => simpanHasilKeServer(peserta)}
                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-[24px] font-bold cursor-pointer"
                  >
                    Coba lagi
                  </button>
                </div>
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
      )}
    </ArenaLayout>
  );
}

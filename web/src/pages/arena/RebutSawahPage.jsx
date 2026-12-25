import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ArenaLayout from '../../layouts/ArenaLayout';
import RoomCode from '../../components/arena/RoomCode';
import Timer from '../../components/arena/Timer';
import OptionTile from '../../components/arena/OptionTile';
import TeamBadge from '../../components/arena/TeamBadge';
import SawahBoard from '../../components/arena/SawahBoard';
import Podium from '../../components/arena/Podium';
import {
  ambilKuis,
  ambilSesiByKode,
  ambilSiswaKelas,
  simpanHasil,
  ubahPetak,
  ubahSesi,
} from '../../services/api';
import { buatSimulasiTim } from '../../hooks/useSimulasiJawaban';
import { infoTim, KODE_TIM } from '../../theme/tokens';

export default function RebutSawahPage() {
  const { kodeRoom } = useParams();
  const navigate = useNavigate();

  const [sesi, setSesi] = useState(null);
  const [daftarSoal, setDaftarSoal] = useState([]);
  const [siswaList, setSiswaList] = useState([]);
  const [petakSawah, setPetakSawah] = useState([]);

  const [memuat, setMemuat] = useState(true);
  const [error, setError] = useState('');

  // Fase: lobi | soal | buka_jawaban | pilih_petak | habis_soal | podium
  const [fase, setFase] = useState('lobi');
  const [idxSoal, setIdxSoal] = useState(0);
  const [sisaDetik, setSisaDetik] = useState(0);
  const [hasilTim, setHasilTim] = useState([]); // [{ tim, anggota, benar, waktu_ms }]
  const [timPemenangGiliran, setTimPemenangGiliran] = useState(null);
  const [sedangSimpanPetak, setSedangSimpanPetak] = useState(false);
  const [pesanPetak, setPesanPetak] = useState('');

  const [statusSimpan, setStatusSimpan] = useState('idle');
  const [errorSimpan, setErrorSimpan] = useState('');

  const semuaJawabanRef = useRef([]);
  const cacheGiliranRef = useRef(new Map());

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
      setPetakSawah(s.petak_sawah || []);
      setDaftarSoal(kuis.soal || []);
      setSiswaList(siswa);
      setFase('lobi');
      setIdxSoal(0);
      semuaJawabanRef.current = [];
      cacheGiliranRef.current.clear();
    } catch (err) {
      setError(err.message || 'Gagal memuat sesi Rebut Sawah');
    } finally {
      setMemuat(false);
    }
  }, [kodeRoom]);

  useEffect(() => {
    muat();
  }, [muat]);

  const soalAktif = daftarSoal[idxSoal] || null;

  // Skor tiap tim berdasarkan total nilai petak yang dimiliki
  const skorTim = useMemo(() => {
    return KODE_TIM.map((kode) => {
      const milik = petakSawah.filter((p) => p.tim_pemilik === kode);
      return {
        tim: kode,
        nilai: milik.reduce((acc, p) => acc + Number(p.nilai || 0), 0),
        jumlah_petak: milik.length,
        anggota: siswaList.filter((s) => s.tim_default === kode).length,
      };
    });
  }, [petakSawah, siswaList]);

  const petakKosongCount = useMemo(
    () => petakSawah.filter((p) => !p.tim_pemilik).length,
    [petakSawah]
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

  const bukaJawaban = useCallback(() => {
    if (fase !== 'soal' || !soalAktif) return;

    const kunciCache = `${idxSoal}:${soalAktif.id}`;
    if (!cacheGiliranRef.current.has(kunciCache)) {
      const sim = buatSimulasiTim(soalAktif, siswaList);
      cacheGiliranRef.current.set(kunciCache, sim);

      const jawabanBaru = sim.hasilSiswa.map(
        ({ siswa_id, soal_id, opsi_id, isian, waktu_ms, yakin }) => ({
          siswa_id,
          soal_id,
          opsi_id,
          isian,
          waktu_ms,
          yakin,
        })
      );
      semuaJawabanRef.current = [...semuaJawabanRef.current, ...jawabanBaru];
    }

    const sim = cacheGiliranRef.current.get(kunciCache);
    setHasilTim(sim.ringkasanTim);
    setFase('buka_jawaban');
  }, [fase, soalAktif, idxSoal, siswaList]);

  // Otomatis buka jawaban ketika waktu habis
  useEffect(() => {
    if (fase === 'soal' && soalAktif && sisaDetik === 0) {
      const t = setTimeout(() => {
        bukaJawaban();
      }, 300);
      return () => clearTimeout(t);
    }
  }, [fase, soalAktif, sisaDetik, bukaJawaban]);

  const toggleTimBenar = (kodeTim) => {
    setHasilTim((prev) =>
      prev.map((item) => (item.tim === kodeTim ? { ...item, benar: !item.benar } : item))
    );
  };

  // Tim tercepat yang dicentang benar berhak memilih 1 petak
  const timTercepatBenar = useMemo(() => {
    const benarList = hasilTim.filter((t) => t.benar);
    if (benarList.length === 0) return null;
    return [...benarList].sort((a, b) => a.waktu_ms - b.waktu_ms)[0];
  }, [hasilTim]);

  const akhiriKePodium = useCallback(async () => {
    setFase('podium');
    if (!sesi) return;
    setStatusSimpan('menyimpan');
    setErrorSimpan('');
    try {
      await simpanHasil(sesi.id, {
        peserta: siswaList.map((sw) => ({
          siswa_id: sw.id,
          tim: sw.tim_default,
          tereliminasi: false,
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
  }, [sesi, siswaList]);

  const majuGiliran = useCallback(
    (petakSisaCount) => {
      if (petakSisaCount === 0) {
        akhiriKePodium();
        return;
      }
      if (idxSoal + 1 < daftarSoal.length) {
        const berikutnya = idxSoal + 1;
        setIdxSoal(berikutnya);
        setSisaDetik(Number(daftarSoal[berikutnya]?.durasi_detik || 30));
        setFase('soal');
      } else {
        setFase('habis_soal');
      }
    },
    [idxSoal, daftarSoal, akhiriKePodium]
  );

  const lanjutSetelahBukaJawaban = useCallback(() => {
    if (timTercepatBenar && petakKosongCount > 0) {
      setTimPemenangGiliran(timTercepatBenar.tim);
      setPesanPetak('');
      setFase('pilih_petak');
    } else {
      majuGiliran(petakKosongCount);
    }
  }, [timTercepatBenar, petakKosongCount, majuGiliran]);

  const pilihPetakDiPapan = async (petak) => {
    if (fase !== 'pilih_petak' || !timPemenangGiliran || sedangSimpanPetak) return;
    setSedangSimpanPetak(true);
    setPesanPetak('');
    try {
      const petakTerbaru = await ubahPetak(sesi.id, petak.id, timPemenangGiliran);
      const papanBaru = petakSawah.map((p) => (p.id === petak.id ? petakTerbaru : p));
      setPetakSawah(papanBaru);
      const sisa = papanBaru.filter((p) => !p.tim_pemilik).length;
      setTimPemenangGiliran(null);
      majuGiliran(sisa);
    } catch (err) {
      setPesanPetak(err.message || 'Gagal merebut petak');
    } finally {
      setSedangSimpanPetak(false);
    }
  };

  // Pintasan keyboard Spasi untuk aksi utama
  useEffect(() => {
    const saatTombol = (e) => {
      if (e.code !== 'Space') return;
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (memuat || error || fase === 'pilih_petak' || fase === 'podium' || fase === 'habis_soal') {
        return;
      }
      e.preventDefault();
      if (fase === 'lobi' && daftarSoal.length > 0) {
        setSisaDetik(Number(daftarSoal[0]?.durasi_detik || 30));
        setFase('soal');
      } else if (fase === 'soal') {
        bukaJawaban();
      } else if (fase === 'buka_jawaban') {
        lanjutSetelahBukaJawaban();
      }
    };
    window.addEventListener('keydown', saatTombol);
    return () => window.removeEventListener('keydown', saatTombol);
  }, [memuat, error, fase, daftarSoal, bukaJawaban, lanjutSetelahBukaJawaban]);

  if (memuat || error) {
    return (
      <ArenaLayout>
        <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center">
          {memuat ? (
            <p className="text-[28px] text-slate-300" role="status">
              Memuat papan Rebut Sawah…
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

  // Hitung peserta dengan poin 100 per jawaban benar untuk podium siswa
  const poinSiswa = new Map();
  semuaJawabanRef.current.forEach((j) => {
    const soal = daftarSoal.find((s) => s.id === j.soal_id);
    const kunci = soal?.opsi?.find((o) => o.is_kunci);
    const benar =
      soal?.tipe === 'isian'
        ? String(j.isian || '').trim().toLowerCase() === String(kunci?.teks || '').trim().toLowerCase()
        : Number(j.opsi_id) === Number(kunci?.id);
    if (benar) {
      poinSiswa.set(j.siswa_id, (poinSiswa.get(j.siswa_id) || 0) + 100);
    }
  });
  const pesertaPodium = siswaList.map((sw) => ({
    siswa_id: sw.id,
    nama: sw.nama,
    tim: sw.tim_default,
    poin: poinSiswa.get(sw.id) || 0,
  }));

  const klasemenSawah = [...skorTim]
    .sort((a, b) => (b.nilai !== a.nilai ? b.nilai - a.nilai : b.jumlah_petak - a.jumlah_petak))
    .map((t) => ({
      tim: t.tim,
      nilai: t.nilai,
      ket: `${t.jumlah_petak} petak`,
    }));

  const kunciIsian = soalAktif?.opsi?.find((o) => o.is_kunci)?.teks || '';

  return (
    <ArenaLayout>
      {/* FASE LOBI */}
      {fase === 'lobi' && (
        <div className="flex-1 grid grid-cols-12 gap-5 min-h-0">
          <div className="col-span-6 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <span className="inline-block px-4 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-[24px] font-bold">
                🌾 Rebut Sawah · Papan 5×5
              </span>
              <h1 className="text-4xl font-black text-white">{sesi.nama}</h1>
              <p className="text-[24px] text-slate-300">
                {sesi.kuis_judul} · {sesi.kelas_nama} · {daftarSoal.length} soal
              </p>
            </div>

            <RoomCode kode={sesi.kode_room} />

            <div className="bg-slate-900/80 border border-slate-700 rounded-2xl p-4 space-y-2">
              <h2 className="text-[24px] font-extrabold text-indigo-300">Kelompok Tim Kelas</h2>
              <div className="grid grid-cols-2 gap-2.5">
                {skorTim.map((t) => (
                  <div
                    key={t.tim}
                    className="rounded-xl bg-slate-800 px-3 py-2 flex items-center justify-between"
                  >
                    <TeamBadge tim={t.tim} ukuran="kecil" />
                    <span className="text-[24px] font-bold text-slate-200">{t.anggota} siswa</span>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              disabled={daftarSoal.length === 0}
              onClick={() => {
                setSisaDetik(Number(daftarSoal[0]?.durasi_detik || 30));
                setFase('soal');
              }}
              className="w-full py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[28px] font-black transition cursor-pointer disabled:opacity-50"
            >
              ▶ Mulai permainan (Spasi)
            </button>
          </div>

          <div className="col-span-6 bg-slate-900/80 border border-slate-700 rounded-3xl p-4 flex flex-col gap-3 min-h-0">
            <div className="flex items-center justify-between">
              <h2 className="text-[24px] font-extrabold text-amber-300">Papan Sawah (25 Petak)</h2>
              <span className="text-[24px] text-slate-300">{petakKosongCount} petak kosong</span>
            </div>
            <div className="flex-1 min-h-0">
              <SawahBoard petakSawah={petakSawah} />
            </div>
          </div>
        </div>
      )}

      {/* FASE SOAL, BUKA JAWABAN, PILIH PETAK */}
      {(fase === 'soal' || fase === 'buka_jawaban' || fase === 'pilih_petak') && soalAktif && (
        <div className="flex-1 grid grid-cols-12 gap-5 min-h-0">
          {/* Kolom kiri: Soal / Hasil Tim / Instruksi Pilih Petak */}
          <div className="col-span-5 flex flex-col justify-between gap-4 min-h-0">
            <div className="flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5">
                <span className="px-4 py-1.5 rounded-xl bg-indigo-600 text-white text-[24px] font-black">
                  Giliran {idxSoal + 1} / {daftarSoal.length}
                </span>
                <span className="px-3 py-1.5 rounded-xl bg-slate-800 text-indigo-200 text-[24px] font-bold">
                  {soalAktif.bloom}
                </span>
              </div>
              {fase === 'soal' && (
                <Timer durasiDetik={soalAktif.durasi_detik} sisaDetik={sisaDetik} />
              )}
            </div>

            {fase === 'pilih_petak' && timPemenangGiliran ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center rounded-3xl bg-amber-950/50 border-2 border-amber-400 p-6 gap-4">
                <span className="text-5xl">🌾</span>
                <h2 className="text-3xl font-black text-white">Hak Rebut Petak!</h2>
                <TeamBadge tim={timPemenangGiliran} />
                <p className="text-[26px] text-amber-100 font-semibold">
                  Klik salah satu petak kosong di papan sebelah kanan untuk tim{' '}
                  <b>{infoTim(timPemenangGiliran).nama}</b>
                </p>
                {pesanPetak && (
                  <p role="alert" className="text-[24px] text-rose-300 font-bold">
                    {pesanPetak}
                  </p>
                )}
              </div>
            ) : (
              <>
                <div className="rounded-2xl bg-slate-900/90 border border-slate-700 p-5 shrink-0">
                  <p className="text-[26px] font-black text-white leading-snug">
                    {soalAktif.teks}
                  </p>
                </div>

                {fase === 'soal' ? (
                  <div className="flex-1 min-h-0 flex flex-col justify-center">
                    {soalAktif.tipe === 'isian' ? (
                      <div className="rounded-2xl bg-indigo-950/70 border-2 border-indigo-400/60 p-8 text-center">
                        <p className="text-3xl font-black text-white">Jawab di HP 📱</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-2.5 overflow-y-auto">
                        {(soalAktif.opsi || []).map((o) => (
                          <OptionTile key={o.id} huruf={o.huruf} teks={o.teks} terungkap={false} />
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex-1 min-h-0 flex flex-col gap-3 overflow-y-auto pr-1">
                    {soalAktif.tipe === 'isian' ? (
                      <div className="rounded-2xl bg-emerald-900/60 border-2 border-emerald-400 p-4">
                        <span className="text-[24px] font-bold text-emerald-200">
                          Jawaban Benar: <b className="text-white">{kunciIsian}</b>
                        </span>
                      </div>
                    ) : (
                      <div className="rounded-2xl bg-emerald-900/40 border border-emerald-500/60 p-4">
                        <span className="text-[24px] font-bold text-emerald-200">
                          Kunci:{' '}
                          <b className="text-white">
                            {soalAktif.opsi?.find((o) => o.is_kunci)?.huruf}.{' '}
                            {soalAktif.opsi?.find((o) => o.is_kunci)?.teks}
                          </b>
                        </span>
                      </div>
                    )}

                    {/* Centang benar/salah tiap tim (guru bisa mengubah sebelum lanjut) */}
                    <div className="rounded-2xl bg-slate-900/90 border border-slate-700 p-4 space-y-2.5">
                      <div className="text-[24px] font-extrabold text-indigo-300">
                        Hasil Tim (klik untuk ubah benar/salah)
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        {hasilTim.map((ht) => {
                          const tercepat = timTercepatBenar?.tim === ht.tim;
                          return (
                            <button
                              key={ht.tim}
                              type="button"
                              onClick={() => toggleTimBenar(ht.tim)}
                              className={`rounded-xl border-2 px-3 py-2 flex items-center justify-between gap-2 cursor-pointer transition ${
                                ht.benar
                                  ? tercepat
                                    ? 'bg-emerald-900/70 border-amber-300 ring-2 ring-amber-300'
                                    : 'bg-emerald-950/60 border-emerald-500'
                                  : 'bg-slate-800/70 border-slate-700 opacity-70'
                              }`}
                            >
                              <TeamBadge tim={ht.tim} ukuran="kecil" />
                              <span className="text-[24px] font-black text-white">
                                {ht.benar ? (tercepat ? '👑 ✓' : '✓') : '✕'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}

            <div className="shrink-0">
              {fase === 'soal' && (
                <button
                  type="button"
                  onClick={bukaJawaban}
                  className="w-full py-3.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[26px] font-black transition cursor-pointer"
                >
                  👁️ Buka jawaban (Spasi)
                </button>
              )}
              {fase === 'buka_jawaban' && (
                <button
                  type="button"
                  onClick={lanjutSetelahBukaJawaban}
                  className="w-full py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[26px] font-black transition cursor-pointer"
                >
                  {timTercepatBenar && petakKosongCount > 0
                    ? `🌾 Tim ${infoTim(timTercepatBenar.tim).nama} pilih petak (Spasi)`
                    : 'Tidak ada yang benar · Lanjut (Spasi) →'}
                </button>
              )}
            </div>
          </div>

          {/* Kolom kanan: Skor Tim & Papan 5x5 */}
          <div className="col-span-7 flex flex-col gap-3 min-h-0">
            <div className="grid grid-cols-4 gap-2.5 shrink-0">
              {skorTim.map((t) => {
                const info = infoTim(t.tim);
                return (
                  <div
                    key={t.tim}
                    className="rounded-2xl px-3 py-2 flex flex-col items-center shadow-sm"
                    style={{ backgroundColor: info.bg, color: info.fg }}
                  >
                    <span className="text-[24px] font-extrabold leading-tight truncate max-w-full">
                      {info.ikon} {info.nama}
                    </span>
                    <span className="text-[26px] font-black tabular-nums leading-tight">
                      {t.nilai}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="flex-1 min-h-0 bg-slate-900/90 border border-slate-700 rounded-3xl p-4">
              <SawahBoard
                petakSawah={petakSawah}
                bisaDipilih={fase === 'pilih_petak'}
                sedangSimpan={sedangSimpanPetak}
                onPilihPetak={pilihPetakDiPapan}
              />
            </div>
          </div>
        </div>
      )}

      {/* FASE SOAL HABIS TAPI PETAK MASIH KOSONG */}
      {fase === 'habis_soal' && (
        <div className="flex-1 flex flex-col items-center justify-center text-center gap-6">
          <div className="text-5xl">🌾</div>
          <h2 className="text-4xl font-black text-white">Semua soal sudah dimainkan!</h2>
          <p className="text-[26px] text-slate-300">
            Masih ada <b className="text-amber-300">{petakKosongCount} petak kosong</b> di papan.
            Ulangi soal dari awal atau akhiri permainan sekarang?
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <button
              type="button"
              onClick={() => {
                cacheGiliranRef.current.clear();
                setIdxSoal(0);
                setSisaDetik(Number(daftarSoal[0]?.durasi_detik || 30));
                setFase('soal');
              }}
              className="px-7 py-4 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white text-[26px] font-black cursor-pointer"
            >
              🔄 Ulangi soal dari awal
            </button>
            <button
              type="button"
              onClick={akhiriKePodium}
              className="px-7 py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[26px] font-black cursor-pointer"
            >
              🏆 Selesai & lihat pemenang
            </button>
          </div>
        </div>
      )}

      {/* FASE PODIUM */}
      {fase === 'podium' && (
        <div className="flex-1 flex flex-col justify-between gap-4 min-h-0">
          <div className="flex-1 min-h-0">
            <Podium
              peserta={pesertaPodium}
              klasemenTim={klasemenSawah}
              judul={`Pemenang Rebut Sawah · ${infoTim(klasemenSawah[0]?.tim).nama}`}
            />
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
                    onClick={akhiriKePodium}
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

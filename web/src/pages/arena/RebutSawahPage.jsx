import { useMemo } from 'react';
import { useParams } from 'react-router-dom';
import ArenaLayout from '../../layouts/ArenaLayout';
import Timer from '../../components/arena/Timer';
import OptionTile from '../../components/arena/OptionTile';
import TeamBadge from '../../components/arena/TeamBadge';
import SawahBoard from '../../components/arena/SawahBoard';
import LobiArena from '../../components/arena/LobiArena';
import LabelMode from '../../components/arena/LabelMode';
import AkhirPermainan from '../../components/arena/AkhirPermainan';
import { useHalamanArena } from '../../hooks/useHalamanArena';
import { useHitungMundur } from '../../hooks/useHitungMundur';
import { infoTim, KODE_TIM } from '../../theme/tokens';

export default function RebutSawahPage() {
  const { kodeRoom } = useParams();
  const { sesi, memuat, error, muat, arena, gantiMode, jumlahSoal, errorDemo } = useHalamanArena(kodeRoom);
  const sisaDetik = useHitungMundur(arena.fase === 'soal' ? arena.batasSoal : 0);
  const sisaKapten = useHitungMundur(arena.fase === 'pilih_petak' ? arena.sawah?.batasKapten : 0);

  const petakSawah = useMemo(() => arena.sawah?.petak || sesi?.petak_sawah || [], [arena.sawah, sesi]);
  const skorTim = useMemo(
    () =>
      KODE_TIM.map((kode) => {
        const milik = petakSawah.filter((p) => p.tim_pemilik === kode);
        return { tim: kode, nilai: milik.reduce((n, p) => n + Number(p.nilai || 0), 0), jumlah_petak: milik.length };
      }),
    [petakSawah]
  );
  const petakKosong = petakSawah.filter((p) => !p.tim_pemilik).length;

  if (memuat || error) {
    return (
      <ArenaLayout>
        <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center">
          {memuat ? (
            <p className="text-[28px] text-slate-300" role="status">Memuat papan Rebut Sawah…</p>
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

  const soal = arena.soal;
  const reveal = arena.fase !== 'soal' && arena.reveal?.soalId === soal?.soalId ? arena.reveal : null;
  const timGiliran = arena.fase === 'pilih_petak' ? arena.sawah?.timGiliran : null;
  const kapten = arena.pemain.find((p) => p.siswa_id === arena.sawah?.kaptenId);
  const guruBolehPilih = Boolean(timGiliran) && sisaKapten === 0;
  const dipilih = arena.fase === 'reveal' ? arena.sawah?.dipilih : null;
  const terakhir = soal && (soal.nomor >= soal.total || petakKosong === 0);

  return (
    <ArenaLayout labelMode={<LabelMode mode={arena.mode} koneksi={arena.koneksi} />}>
      {arena.fase === 'lobi' && (
        <LobiArena
          sesi={sesi}
          arena={arena}
          jumlahSoal={jumlahSoal}
          judulTemplate="🌾 Rebut Sawah · Papan 5×5"
          warnaBadge="bg-emerald-500/20 border-emerald-400/50 text-emerald-200"
          onGantiMode={gantiMode}
          onMulai={() => arena.mulai(sesi.id)}
        />
      )}

      {['soal', 'reveal', 'pilih_petak'].includes(arena.fase) && soal && (
        <div className="flex-1 grid grid-cols-12 gap-5 min-h-0">
          <div className="col-span-5 flex flex-col justify-between gap-4 min-h-0">
            <div className="flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5">
                <span className="px-4 py-1.5 rounded-xl bg-indigo-600 text-white text-[24px] font-black">
                  Giliran {soal.nomor} / {soal.total}
                </span>
                <span className="px-3 py-1.5 rounded-xl bg-slate-800 text-indigo-200 text-[24px] font-bold">{soal.bloom}</span>
              </div>
              {arena.fase === 'soal' ? (
                <Timer durasiDetik={soal.durasiDetik} sisaDetik={sisaDetik} />
              ) : (
                <span className="text-[24px] font-extrabold text-teal-300 tabular-nums">
                  {reveal ? `${reveal.jumlahBenar} / ${reveal.total} benar` : ''}
                </span>
              )}
            </div>

            {timGiliran ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center rounded-3xl bg-amber-950/50 border-2 border-amber-400 p-6 gap-4">
                <span className="text-5xl">🌾</span>
                <h2 className="text-3xl font-black text-white">Hak Rebut Petak!</h2>
                <TeamBadge tim={timGiliran} />
                {arena.mode === 'live' && !guruBolehPilih ? (
                  <p className="text-[26px] text-amber-100 font-semibold">
                    👑 Kapten <b>{kapten?.nama || infoTim(timGiliran).nama}</b> memilih petak di HP…{' '}
                    <span className="tabular-nums font-black text-white">{sisaKapten} dtk</span>
                  </p>
                ) : (
                  <p className="text-[26px] text-amber-100 font-semibold">
                    {arena.mode === 'live' ? 'Kapten belum memilih. ' : ''}Klik salah satu petak kosong di papan untuk tim{' '}
                    <b>{infoTim(timGiliran).nama}</b>
                  </p>
                )}
              </div>
            ) : (
              <>
                <div className="rounded-2xl bg-slate-900/90 border border-slate-700 p-5 shrink-0">
                  <p className="text-[26px] font-black text-white leading-snug">{soal.teks}</p>
                </div>

                {arena.fase === 'soal' ? (
                  <div className="flex-1 min-h-0 flex flex-col justify-center gap-3">
                    {soal.tipe === 'isian' ? (
                      <div className="rounded-2xl bg-indigo-950/70 border-2 border-indigo-400/60 p-8 text-center">
                        <p className="text-3xl font-black text-white">Jawab di HP 📱</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-2.5 overflow-y-auto">
                        {soal.opsi.map((o) => (
                          <OptionTile key={o.id} huruf={o.huruf} teks={o.teks} terungkap={false} padat />
                        ))}
                      </div>
                    )}
                    <p className="text-[24px] font-bold text-teal-300 tabular-nums">
                      {arena.jumlahJawab.sudah} / {arena.jumlahJawab.total} sudah menjawab
                    </p>
                  </div>
                ) : (
                  <div className="flex-1 min-h-0 flex flex-col gap-3 overflow-y-auto pr-1">
                    {reveal?.kunci && (
                      <div className="rounded-2xl bg-emerald-900/50 border-2 border-emerald-400 p-4">
                        <span className="text-[24px] font-bold text-emerald-200">
                          Jawaban benar:{' '}
                          <b className="text-white">
                            {soal.tipe === 'isian' ? reveal.kunci.teks : `${reveal.kunci.huruf}. ${reveal.kunci.teks}`}
                          </b>
                        </span>
                      </div>
                    )}
                    {dipilih ? (
                      <div className="rounded-2xl bg-slate-900/90 border border-slate-700 p-4 flex flex-wrap items-center gap-2">
                        <TeamBadge tim={dipilih.tim} ukuran="kecil" />
                        <span className="text-[24px] font-bold text-white">
                          merebut petak ({dipilih.baris},{dipilih.kolom}) · dipilih {dipilih.oleh}
                        </span>
                      </div>
                    ) : (
                      <div className="rounded-2xl bg-slate-900/90 border border-slate-700 p-4 text-[24px] font-bold text-slate-300">
                        {reveal?.timTercepat ? (
                          <span className="flex flex-wrap items-center gap-2">
                            Tercepat benar: <TeamBadge tim={reveal.timTercepat} ukuran="kecil" />
                          </span>
                        ) : (
                          'Tidak ada yang menjawab benar di giliran ini'
                        )}
                      </div>
                    )}
                    {reveal?.pembahasan && (
                      <div className="rounded-2xl bg-slate-900 border border-slate-700 p-4">
                        <div className="text-[24px] font-bold text-amber-300 mb-1">💡 Pembahasan</div>
                        <p className="text-[24px] text-slate-200 leading-snug">{reveal.pembahasan}</p>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}

            <div className="shrink-0 space-y-2">
              {arena.pesanAksi && <p role="alert" className="text-[24px] font-bold text-rose-300">⚠️ {arena.pesanAksi}</p>}
              {arena.fase === 'soal' && (
                <button
                  type="button"
                  onClick={arena.bukaJawaban}
                  className="w-full py-3.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[26px] font-black transition cursor-pointer"
                >
                  👁️ Buka jawaban (Spasi)
                </button>
              )}
              {arena.fase === 'reveal' && (
                <button
                  type="button"
                  onClick={arena.lanjut}
                  className="w-full py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[26px] font-black transition cursor-pointer"
                >
                  {terakhir ? '🏆 Selesai & lihat pemenang (Spasi)' : 'Giliran berikutnya (Spasi) →'}
                </button>
              )}
            </div>
          </div>

          <div className="col-span-7 flex flex-col gap-3 min-h-0">
            <div className="grid grid-cols-4 gap-2.5 shrink-0">
              {skorTim.map((t) => {
                const info = infoTim(t.tim);
                return (
                  <div
                    key={t.tim}
                    className={`rounded-2xl px-3 py-2 flex flex-col items-center shadow-sm ${
                      timGiliran === t.tim ? 'ring-4 ring-amber-300' : ''
                    }`}
                    style={{ backgroundColor: info.bg, color: info.fg }}
                  >
                    <span className="text-[24px] font-extrabold leading-tight truncate max-w-full">
                      {info.ikon} {info.nama}
                    </span>
                    <span className="text-[26px] font-black tabular-nums leading-tight">{t.nilai}</span>
                  </div>
                );
              })}
            </div>

            <div className="flex-1 min-h-0 bg-slate-900/90 border border-slate-700 rounded-3xl p-4">
              <SawahBoard
                petakSawah={petakSawah}
                bisaDipilih={guruBolehPilih}
                onPilihPetak={(p) => arena.pilihPetak(p.baris, p.kolom)}
              />
            </div>
          </div>
        </div>
      )}

      {(arena.fase === 'menyimpan' || arena.fase === 'selesai') && <AkhirPermainan arena={arena} sesi={sesi} sawah />}

      {errorDemo && <p role="alert" className="text-[24px] font-bold text-rose-300 text-center">{errorDemo}</p>}
    </ArenaLayout>
  );
}

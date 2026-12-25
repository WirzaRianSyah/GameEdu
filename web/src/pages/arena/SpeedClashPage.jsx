import { useMemo } from 'react';
import { useParams } from 'react-router-dom';
import ArenaLayout from '../../layouts/ArenaLayout';
import Timer from '../../components/arena/Timer';
import OptionTile from '../../components/arena/OptionTile';
import Leaderboard from '../../components/arena/Leaderboard';
import TeamBadge from '../../components/arena/TeamBadge';
import LobiArena from '../../components/arena/LobiArena';
import LabelMode from '../../components/arena/LabelMode';
import AkhirPermainan from '../../components/arena/AkhirPermainan';
import { useHalamanArena } from '../../hooks/useHalamanArena';
import { useHitungMundur } from '../../hooks/useHitungMundur';
import { NAMA_MODE } from '../../theme/tokens';

export default function SpeedClashPage() {
  const { kodeRoom } = useParams();
  const { sesi, memuat, error, muat, arena, gantiMode, jumlahSoal, errorDemo } = useHalamanArena(kodeRoom);
  const sisaDetik = useHitungMundur(arena.fase === 'soal' ? arena.batasSoal : 0);

  const pemilihPerOpsi = useMemo(
    () => new Map((arena.reveal?.distribusi || []).map((d) => [d.opsiId, d.jumlah])),
    [arena.reveal]
  );

  if (memuat || error) {
    return (
      <ArenaLayout>
        <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center">
          {memuat ? (
            <p className="text-[28px] text-slate-300" role="status">Memuat sesi Speed Clash…</p>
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
  const reveal = arena.reveal;
  const modeArena = sesi.mode === 'arena';
  const terungkap = arena.fase === 'reveal' && reveal?.soalId === soal?.soalId;

  return (
    <ArenaLayout labelMode={<LabelMode mode={arena.mode} koneksi={arena.koneksi} />}>
      {arena.fase === 'lobi' && (
        <LobiArena
          sesi={sesi}
          arena={arena}
          jumlahSoal={jumlahSoal}
          judulTemplate={`⚡ Speed Clash · Mode ${NAMA_MODE[sesi.mode] || sesi.mode}`}
          warnaBadge="bg-orange-500/20 border-orange-400/50 text-orange-200"
          onGantiMode={gantiMode}
          onMulai={() => arena.mulai(sesi.id)}
        />
      )}

      {(arena.fase === 'soal' || arena.fase === 'reveal') && soal && (
        <div className="flex-1 flex flex-col justify-between gap-4 min-h-0">
          <div className="flex items-center justify-between gap-4 shrink-0">
            <div className="flex flex-wrap items-center gap-3">
              <span className="px-4 py-1.5 rounded-xl bg-indigo-600 text-white text-[24px] font-black">
                Soal {soal.nomor} / {soal.total}
              </span>
              <span className="px-4 py-1.5 rounded-xl bg-slate-800 border border-slate-700 text-indigo-200 text-[24px] font-bold">
                {soal.bloom} · {soal.kesulitan}
              </span>
              {soal.revival && (
                <span className="px-4 py-1.5 rounded-xl bg-amber-400 text-slate-950 text-[24px] font-black animate-pulse">
                  🔥 REVIVAL! Semua siswa aktif kembali
                </span>
              )}
            </div>

            <div className="flex items-center gap-5">
              <div className="text-right">
                <div className="text-[24px] font-extrabold text-teal-300 tabular-nums">
                  {terungkap ? reveal.jumlahMenjawab : arena.jumlahJawab.sudah} /{' '}
                  {terungkap ? reveal.total : arena.jumlahJawab.total} sudah menjawab
                </div>
                {terungkap && (
                  <div className="text-[24px] font-bold text-emerald-300">✓ {reveal.jumlahBenar} siswa menjawab benar</div>
                )}
              </div>
              {arena.fase === 'soal' && <Timer durasiDetik={soal.durasiDetik} sisaDetik={sisaDetik} />}
            </div>
          </div>

          <div className="rounded-3xl bg-slate-900/90 border border-slate-700 px-7 py-5 shrink-0">
            <p className="text-3xl font-black text-white leading-snug">{soal.teks}</p>
          </div>

          {!terungkap ? (
            <div className="flex-1 min-h-0 flex flex-col justify-center">
              {soal.tipe === 'isian' ? (
                <div className="rounded-3xl bg-indigo-950/70 border-2 border-indigo-400/60 p-10 text-center space-y-2">
                  <div className="text-5xl">📱</div>
                  <p className="text-3xl font-black text-white">Jawab di HP</p>
                  <p className="text-[24px] text-indigo-200">Siswa mengetik jawaban singkat di perangkat masing-masing</p>
                </div>
              ) : (
                <div className={`grid gap-4 h-full max-h-[300px] ${soal.tipe === 'bs' ? 'grid-cols-2' : 'grid-cols-2 grid-rows-2'}`}>
                  {soal.opsi.map((o) => (
                    <OptionTile key={o.id} huruf={o.huruf} teks={o.teks} terungkap={false} />
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="flex-1 min-h-0 grid grid-cols-12 gap-4">
              <div className="col-span-6 flex flex-col gap-3 min-h-0">
                {soal.tipe === 'isian' ? (
                  <div className="rounded-2xl bg-emerald-900/60 border-2 border-emerald-400 p-5 space-y-2 shrink-0">
                    <span className="text-[24px] font-bold text-emerald-200">Jawaban Benar:</span>
                    <div className="text-4xl font-black text-white">{reveal.kunci?.teks}</div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2 p-1 shrink-0">
                    {soal.opsi.map((o) => (
                      <OptionTile
                        key={o.id}
                        huruf={o.huruf}
                        teks={o.teks}
                        terungkap
                        padat
                        isKunci={o.id === reveal.kunci?.opsiId}
                        jumlahPemilih={pemilihPerOpsi.get(o.id) || 0}
                        totalPemilih={reveal.jumlahMenjawab}
                      />
                    ))}
                  </div>
                )}

                {reveal.pembahasan && (
                  <div className="flex-1 min-h-0 rounded-2xl bg-slate-900 border border-slate-700 px-4 py-3 overflow-y-auto">
                    <div className="text-[24px] font-bold text-amber-300">💡 Pembahasan</div>
                    <p className="text-[24px] text-slate-200 leading-snug">{reveal.pembahasan}</p>
                  </div>
                )}
              </div>

              <div className="col-span-6 min-h-0">
                <Leaderboard peserta={arena.leaderboard.pemain} timServer={arena.leaderboard.tim} modeArena={modeArena} />
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-4 shrink-0">
            <div className="flex items-center gap-2">
              {['A', 'B', 'C', 'D'].map((k) => (
                <TeamBadge key={k} tim={k} ukuran="kecil" />
              ))}
            </div>
            {arena.pesanAksi && <span role="alert" className="text-[24px] font-bold text-rose-300">⚠️ {arena.pesanAksi}</span>}

            {arena.fase === 'soal' ? (
              <button
                type="button"
                onClick={arena.bukaJawaban}
                className="px-7 py-3.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[26px] font-black transition cursor-pointer"
              >
                👁️ Buka jawaban (Spasi)
              </button>
            ) : (
              <button
                type="button"
                onClick={arena.lanjut}
                className="px-7 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[26px] font-black transition cursor-pointer"
              >
                {soal.nomor < soal.total ? 'Soal berikutnya (Spasi) →' : '🏆 Lihat podium (Spasi)'}
              </button>
            )}
          </div>
        </div>
      )}

      {(arena.fase === 'menyimpan' || arena.fase === 'selesai') && <AkhirPermainan arena={arena} sesi={sesi} />}

      {errorDemo && <p role="alert" className="text-[24px] font-bold text-rose-300 text-center">{errorDemo}</p>}
    </ArenaLayout>
  );
}

import TeamBadge from './TeamBadge';
import { infoTim, KODE_TIM } from '../../theme/tokens';

// Papan peringkat 5 besar siswa + total poin tiap tim
// timServer: [{ tim, poin }] dari leaderboard:update (kalau kosong, dihitung dari peserta)
export default function Leaderboard({ peserta = [], modeArena = false, timServer = null }) {
  const urut = [...peserta].sort((a, b) => Number(b.poin || 0) - Number(a.poin || 0));
  const limaBesar = urut.slice(0, 5);

  const skorTim = timServer?.length
    ? timServer.map((t) => ({ kode: t.tim, poin: Number(t.poin || 0) }))
    : KODE_TIM.map((kode) => ({
        kode,
        poin: peserta
          .filter((p) => p.tim === kode)
          .reduce((acc, p) => acc + Number(p.poin || 0), 0),
      })).sort((a, b) => b.poin - a.poin);

  return (
    <div className="grid grid-cols-12 gap-4 h-full min-h-0">
      {/* 5 Besar Siswa */}
      <div className="col-span-6 bg-slate-900/90 border border-slate-700 rounded-2xl p-4 flex flex-col min-h-0">
        <h3 className="text-[24px] font-extrabold text-indigo-300 mb-2">🏆 5 Besar Sementara</h3>
        <div className="space-y-1.5 overflow-y-auto pr-1">
          {limaBesar.map((p, idx) => {
            const t = infoTim(p.tim);
            return (
              <div
                key={p.siswa_id}
                className={`flex items-center justify-between gap-2 rounded-xl px-3 py-1.5 border transition ${
                  p.tereliminasi && modeArena
                    ? 'bg-rose-950/50 border-rose-700/60 opacity-75'
                    : 'bg-slate-800/80 border-slate-700'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-8 text-[24px] font-black text-amber-300 shrink-0">
                    {['🥇', '🥈', '🥉'][idx] ?? `${idx + 1}.`}
                  </span>
                  <span
                    className="w-3.5 h-3.5 rounded-full shrink-0"
                    style={{ backgroundColor: t.bg }}
                    aria-hidden="true"
                  />
                  <span className="text-[24px] font-bold text-white truncate">{p.nama}</span>
                  {p.tereliminasi && modeArena && (
                    <span className="px-2 py-0.5 rounded bg-rose-600 text-white text-[24px] font-bold shrink-0">
                      Eliminasi
                    </span>
                  )}
                </div>
                <span className="text-[24px] font-black text-emerald-300 tabular-nums shrink-0">
                  {Number(p.poin || 0).toLocaleString('id-ID')}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Total Poin Tiap Tim */}
      <div className="col-span-6 bg-slate-900/90 border border-slate-700 rounded-2xl p-4 flex flex-col justify-between min-h-0">
        <h3 className="text-[24px] font-extrabold text-teal-300 mb-2">⚔️ Poin Tim</h3>
        <div className="space-y-2 my-auto overflow-y-auto overflow-x-hidden">
          {skorTim.map((st) => (
            <div
              key={st.kode}
              className="flex items-center justify-between gap-2 rounded-xl bg-slate-800/70 px-3 py-1.5 min-w-0"
            >
              <TeamBadge tim={st.kode} ukuran="kecil" />
              <span className="text-[24px] font-black text-white tabular-nums shrink-0">
                {st.poin.toLocaleString('id-ID')}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

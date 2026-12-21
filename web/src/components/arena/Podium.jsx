import TeamBadge from './TeamBadge';
import { infoTim, KODE_TIM } from '../../theme/tokens';

// Tampilan podium juara 1-3 + klasemen akhir tiap tim
export default function Podium({ peserta = [], klasemenTim = null, judul = 'Podium Juara' }) {
  const urut = [...peserta].sort((a, b) => Number(b.poin || 0) - Number(a.poin || 0));
  const juara = [urut[1], urut[0], urut[2]].filter(Boolean); // urutan visual 2 - 1 - 3

  const skorTim =
    klasemenTim ||
    KODE_TIM.map((kode) => ({
      tim: kode,
      nilai: peserta
        .filter((p) => p.tim === kode)
        .reduce((acc, p) => acc + Number(p.poin || 0), 0),
      ket: `${peserta.filter((p) => p.tim === kode).length} siswa`,
    })).sort((a, b) => b.nilai - a.nilai);

  return (
    <div className="flex flex-col gap-5 h-full justify-between">
      <div className="text-center">
        <h2 className="text-4xl font-black text-amber-300">🏆 {judul}</h2>
      </div>

      {/* Podium 1-3 */}
      <div className="grid grid-cols-3 gap-4 items-end max-w-5xl w-full mx-auto">
        {juara.map((p) => {
          const rank = urut.findIndex((x) => x.siswa_id === p.siswa_id) + 1;
          const tinggi = rank === 1 ? 'py-7 bg-amber-500/20 border-amber-300' : rank === 2 ? 'py-5 bg-slate-800 border-slate-400' : 'py-4 bg-orange-950/40 border-orange-400';
          const tim = infoTim(p.tim);
          return (
            <div
              key={p.siswa_id}
              className={`rounded-2xl border-2 px-5 text-center flex flex-col items-center gap-2 ${tinggi}`}
            >
              <span className="text-4xl">{rank === 1 ? '🥇' : rank === 2 ? '🥈' : '🥉'}</span>
              <span className="text-[26px] font-black text-white truncate max-w-full">{p.nama}</span>
              <span
                className="px-3 py-0.5 rounded-full text-[24px] font-bold"
                style={{ backgroundColor: tim.bg, color: tim.fg }}
              >
                {tim.ikon} {tim.nama}
              </span>
              <span className="text-3xl font-black text-emerald-300 tabular-nums">
                {Number(p.poin || 0).toLocaleString('id-ID')}
              </span>
            </div>
          );
        })}
      </div>

      {/* Klasemen Tim */}
      <div className="grid grid-cols-4 gap-3 max-w-6xl w-full mx-auto">
        {skorTim.map((st, idx) => (
          <div
            key={st.tim}
            className="rounded-2xl bg-slate-900/90 border border-slate-700 p-4 flex flex-col items-center gap-1.5"
          >
            <span className="text-[24px] font-bold text-slate-400">#{idx + 1}</span>
            <TeamBadge tim={st.tim} />
            <span className="text-3xl font-black text-white tabular-nums">
              {Number(st.nilai || 0).toLocaleString('id-ID')}
            </span>
            {st.ket && <span className="text-[24px] text-slate-400">{st.ket}</span>}
          </div>
        ))}
      </div>
    </div>
  );
}

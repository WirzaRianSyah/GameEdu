import { QRCodeSVG } from 'qrcode.react';
import RoomCode from './RoomCode';
import { alamatHalamanSiswa, infoTim } from '../../theme/tokens';

// Lobi bersama Speed Clash & Rebut Sawah: pemain yang benar-benar bergabung + kode room + QR halaman siswa
export default function LobiArena({ sesi, arena, judulTemplate, warnaBadge, onGantiMode, onMulai, jumlahSoal }) {
  const live = arena.mode === 'live';
  const url = alamatHalamanSiswa(arena.alamatLan);
  const pemain = arena.pemain || [];
  const online = pemain.filter((p) => p.online !== false).length;
  const bisaMulai = jumlahSoal > 0 && pemain.length > 0 && (!live || arena.koneksi === 'terhubung');

  return (
    <div className="flex-1 flex flex-col gap-4 min-h-0">
      <div className="flex items-start justify-between gap-5 shrink-0">
        <div className="min-w-0 space-y-1.5">
          <span className={`inline-block px-4 py-1 rounded-full border text-[24px] font-bold ${warnaBadge}`}>
            {judulTemplate}
          </span>
          <h1 className="text-4xl font-black text-white leading-tight">{sesi.nama}</h1>
          <p className="text-[24px] text-slate-300">
            {sesi.kuis_judul} · {sesi.kelas_nama} · {jumlahSoal} soal
          </p>
          {live && arena.koneksi !== 'terhubung' && arena.pesan && (
            <p role="alert" className="text-[24px] font-bold text-rose-300">⚠️ {arena.pesan}</p>
          )}
        </div>

        <div className="flex items-stretch gap-4 shrink-0">
          <RoomCode kode={sesi.kode_room} besar />
          {live ? (
            <div className="rounded-2xl bg-white p-3 flex flex-col items-center gap-1.5 shadow-lg">
              <QRCodeSVG value={url} size={132} level="M" aria-label={`QR code ${url}`} />
              <span className="text-[13px] font-bold text-slate-800 font-mono">{url}</span>
            </div>
          ) : (
            <div className="rounded-2xl bg-amber-950/50 border-2 border-amber-400/60 p-4 max-w-[260px] flex items-center">
              <p className="text-[24px] font-bold text-amber-100 leading-snug">Siswa tidak perlu HP di mode demo</p>
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 min-h-0 bg-slate-900/80 border border-slate-700 rounded-3xl p-5 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-[26px] font-extrabold text-indigo-300">
            👥 {live ? 'Pemain bergabung' : 'Pemain simulasi'} ({live ? `${online} online` : pemain.length})
          </h2>
          {live && (
            <span className="text-[24px] text-slate-400">
              Buka <b className="text-slate-200">{url.replace(/^https?:\/\//, '')}</b> → masuk → Gabung
            </span>
          )}
        </div>

        {pemain.length === 0 ? (
          <div className="flex-1 grid place-items-center text-center">
            <p className="text-[26px] text-slate-400">
              Menunggu siswa bergabung… scan QR atau masukkan kode room <b className="text-white">{sesi.kode_room}</b>
            </p>
          </div>
        ) : (
          <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-3 gap-3 content-start">
            {pemain.map((p) => {
              const t = infoTim(p.tim);
              return (
                <div
                  key={p.siswa_id}
                  className={`rounded-xl bg-slate-800 border border-slate-700 px-4 py-2 flex items-center justify-between gap-2 transition ${
                    p.online === false ? 'opacity-45' : ''
                  }`}
                >
                  <span className="text-[24px] font-bold text-white truncate">
                    {p.kapten && sesi.template === 'rebut_sawah' ? '👑 ' : ''}
                    {p.nama}
                  </span>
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
        )}
      </div>

      <div className="flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-2 rounded-2xl bg-slate-900 border border-slate-700 p-1.5" role="group" aria-label="Pilih mode">
          {[
            ['live', '📱 Realtime (HP siswa)'],
            ['demo', '🎭 Mode demo'],
          ].map(([kode, label]) => (
            <button
              key={kode}
              type="button"
              aria-pressed={arena.mode === kode}
              onClick={() => onGantiMode(kode)}
              className={`px-4 py-2 rounded-xl text-[24px] font-bold transition cursor-pointer ${
                arena.mode === kode ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <button
          type="button"
          disabled={!bisaMulai}
          onClick={onMulai}
          className="px-8 py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[28px] font-black transition cursor-pointer shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {pemain.length === 0 ? 'Menunggu pemain…' : '▶ Mulai permainan (Spasi)'}
        </button>
      </div>
    </div>
  );
}

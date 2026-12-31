import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import MainLayout from '../../layouts/MainLayout';
import TombolOpsi from '../../components/main/TombolOpsi';
import { gabungSesiSiswa } from '../../services/api';
import { usePemainArena } from '../../hooks/usePemainArena';
import { useHitungMundur } from '../../hooks/useHitungMundur';
import { infoTim } from '../../theme/tokens';

function Panel({ warna = 'bg-slate-900 border-slate-700', children }) {
  return <div className={`rounded-3xl border-2 p-6 text-center space-y-3 ${warna}`}>{children}</div>;
}

// Papan 5x5 versi HP untuk kapten tim (sawah:pick)
function PapanPilih({ petak, tim, onPilih }) {
  const t = infoTim(tim);
  const urut = [...petak].sort((a, b) => a.baris - b.baris || a.kolom - b.kolom);
  return (
    <div className="grid grid-cols-5 gap-1.5">
      {urut.map((p) => {
        const milik = p.tim_pemilik ? infoTim(p.tim_pemilik) : null;
        return (
          <button
            key={`${p.baris}-${p.kolom}`}
            type="button"
            disabled={Boolean(milik)}
            onClick={() => onPilih(p.baris, p.kolom)}
            aria-label={`Petak baris ${p.baris} kolom ${p.kolom}, nilai ${p.nilai}${milik ? `, milik ${milik.nama}` : ''}`}
            style={milik ? { backgroundColor: milik.bg, color: milik.fg } : undefined}
            className={`aspect-square rounded-xl border-2 grid place-items-center text-sm font-black leading-none ${
              milik ? 'border-white/60' : 'bg-slate-800 border-amber-300 text-white active:scale-95 cursor-pointer'
            }`}
          >
            <span>
              {Number(p.nilai) === 500 && !milik ? '★' : ''}
              {milik ? milik.ikon : p.nilai}
            </span>
          </button>
        );
      })}
      <p className="col-span-5 text-center text-sm font-bold mt-1" style={{ color: t.bg }}>
        Pilih 1 petak kosong untuk tim {t.nama}
      </p>
    </div>
  );
}

export default function MainRoomPage() {
  const { kodeRoom } = useParams();
  const [gabung, setGabung] = useState({ status: 'memuat', pesan: '' });
  // Input jawaban terikat ke soal tertentu; soal baru -> otomatis kosong lagi
  const [input, setInput] = useState({ soalId: null, isian: '', pilihan: null });

  useEffect(() => {
    let batal = false;
    gabungSesiSiswa(kodeRoom)
      .then(() => !batal && setGabung({ status: 'ok', pesan: '' }))
      .catch((err) => !batal && setGabung({ status: 'gagal', pesan: err.message || 'Gagal bergabung' }));
    return () => {
      batal = true;
    };
  }, [kodeRoom]);

  const arena = usePemainArena(kodeRoom, { aktif: gabung.status === 'ok' });
  const sisa = useHitungMundur(arena.batasSoal);
  const soalId = arena.soal?.soalId;
  const isian = input.soalId === soalId ? input.isian : '';
  const pilihan = input.soalId === soalId ? input.pilihan : null;
  const setIsian = (teks) => setInput({ soalId, isian: teks, pilihan });
  const setPilihan = (id) => setInput({ soalId, isian, pilihan: id });

  const saya = arena.saya;
  const tim = infoTim(saya?.tim);
  const sawah = arena.sawah;
  const kaptenBerhak = sawah?.timGiliran && sawah.kaptenId === saya?.siswa_id;

  let isi;
  if (gabung.status === 'memuat' || (gabung.status === 'ok' && arena.koneksi === 'menghubungkan' && !arena.sesi)) {
    isi = <Panel><p className="text-lg text-slate-300" role="status">Menyambung ke room {kodeRoom}…</p></Panel>;
  } else if (gabung.status === 'gagal' || arena.koneksi === 'ditolak') {
    isi = (
      <Panel warna="bg-rose-950/50 border-rose-700">
        <div className="text-4xl">🚫</div>
        <p className="text-lg font-bold text-rose-100">{gabung.pesan || arena.pesan}</p>
        <Link to="/main/beranda" className="inline-block px-5 py-3 rounded-xl bg-slate-800 font-bold">Kembali ke beranda</Link>
      </Panel>
    );
  } else if (arena.hasilAkhir) {
    const { skorAkhir } = arena.hasilAkhir;
    const posisi = skorAkhir.pemain.find((p) => p.siswa_id === saya?.siswa_id);
    isi = (
      <div className="space-y-4">
        <Panel warna="bg-amber-950/40 border-amber-400">
          <div className="text-5xl">🏆</div>
          <h2 className="text-2xl font-black">Permainan selesai!</h2>
          {posisi && (
            <p className="text-lg">
              Kamu peringkat <b className="text-amber-300 text-2xl">#{posisi.peringkat}</b> dengan{' '}
              <b className="text-emerald-300">{posisi.poin.toLocaleString('id-ID')}</b> poin
            </p>
          )}
        </Panel>
        <ol className="space-y-1.5">
          {skorAkhir.pemain.slice(0, 10).map((p) => {
            const t = infoTim(p.tim);
            return (
              <li
                key={p.siswa_id}
                className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 ${p.siswa_id === saya?.siswa_id ? 'bg-indigo-900 border border-indigo-400' : 'bg-slate-900'}`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span className="w-7 font-black text-amber-300">{p.peringkat}.</span>
                  <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: t.bg }} aria-hidden="true" />
                  <span className="font-bold truncate">{p.nama}</span>
                </span>
                <span className="font-black tabular-nums text-emerald-300">{p.poin.toLocaleString('id-ID')}</span>
              </li>
            );
          })}
        </ol>
        <div className="grid grid-cols-2 gap-2">
          {skorAkhir.tim.map((t, i) => {
            const info = infoTim(t.tim);
            return (
              <div key={t.tim} className="rounded-xl px-3 py-2 font-black flex justify-between" style={{ backgroundColor: info.bg, color: info.fg }}>
                <span>#{i + 1} {info.nama}</span>
                <span className="tabular-nums">{t.poin.toLocaleString('id-ID')}</span>
              </div>
            );
          })}
        </div>
        <Link to="/main/beranda" className="block text-center py-3 rounded-xl bg-slate-800 font-bold">Kembali ke beranda</Link>
      </div>
    );
  } else if (kaptenBerhak) {
    isi = (
      <div className="space-y-3">
        <Panel warna="bg-amber-950/50 border-amber-400">
          <h2 className="text-2xl font-black">👑 Kamu kapten! Rebut petak</h2>
          <p className="text-amber-100">Timmu menjawab benar paling cepat.</p>
        </Panel>
        <PapanPilih petak={sawah.petak} tim={sawah.timGiliran} onPilih={arena.pilihPetak} />
      </div>
    );
  } else if (sawah?.timGiliran) {
    const t = infoTim(sawah.timGiliran);
    isi = (
      <Panel warna="bg-slate-900 border-amber-400/60">
        <div className="text-4xl">🌾</div>
        <p className="text-lg font-bold">
          {sawah.timGiliran === saya?.tim ? 'Kapten timmu sedang memilih petak…' : `Tim ${t.nama} sedang memilih petak…`}
        </p>
      </Panel>
    );
  } else if (arena.hasil && arena.hasil.soalId === soalId) {
    const h = arena.hasil;
    isi = (
      <div className="space-y-3">
        <Panel warna={h.benar ? 'bg-emerald-900/60 border-emerald-400' : 'bg-rose-950/60 border-rose-500'}>
          <div className="text-6xl">{h.benar ? '✅' : h.menjawab ? '❌' : '⌛'}</div>
          <h2 className="text-3xl font-black">{h.benar ? 'Benar!' : h.menjawab ? 'Salah' : 'Tidak menjawab'}</h2>
          <p className="text-2xl font-black text-amber-300">+{h.poin} poin</p>
          <p className="text-slate-200">Jawaban benar: <b>{h.kunciTeks}</b></p>
          {h.tereliminasi && <p className="font-bold text-rose-200">Kamu tereliminasi. Tunggu revival di soal kelipatan 3!</p>}
        </Panel>
        {h.pembahasan && (
          <div className="rounded-2xl bg-slate-900 border border-slate-700 p-4">
            <p className="font-bold text-amber-300 mb-1">💡 Pembahasan</p>
            <p className="text-slate-200">{h.pembahasan}</p>
          </div>
        )}
        <p className="text-center text-slate-400">Tunggu soal berikutnya…</p>
      </div>
    );
  } else if (arena.soal && arena.terkirim) {
    isi = (
      <Panel warna="bg-indigo-950/60 border-indigo-400">
        <div className="text-5xl">📨</div>
        <h2 className="text-2xl font-black">Jawaban terkirim</h2>
        <p className="text-indigo-200">Tunggu guru membuka jawaban di papan…</p>
      </Panel>
    );
  } else if (arena.soal && saya?.tereliminasi && !arena.soal.revival && sesiEliminasi(arena.sesi)) {
    isi = (
      <Panel warna="bg-rose-950/50 border-rose-700">
        <div className="text-5xl">💀</div>
        <h2 className="text-2xl font-black">Kamu tereliminasi</h2>
        <p className="text-rose-100">Ikuti soalnya di papan. Semua hidup lagi di soal kelipatan 3!</p>
      </Panel>
    );
  } else if (arena.soal && sisa > 0) {
    const s = arena.soal;
    isi = (
      <div className="flex-1 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="px-3 py-1 rounded-lg bg-indigo-600 font-black">Soal {s.nomor}/{s.total}</span>
          <span className={`text-3xl font-black tabular-nums ${sisa <= 5 ? 'text-rose-400 animate-pulse' : 'text-teal-300'}`} role="timer">
            {sisa}
          </span>
        </div>
        <p className="text-lg font-bold leading-snug">{s.teks}</p>
        {s.tipe === 'isian' ? (
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (isian.trim()) arena.jawab({ isian: isian.trim() });
            }}
          >
            <input
              value={isian}
              onChange={(e) => setIsian(e.target.value)}
              placeholder="Ketik jawabanmu"
              aria-label="Jawaban isian"
              autoFocus
              className="w-full rounded-2xl bg-slate-900 border-2 border-indigo-400 outline-none px-4 py-4 text-2xl font-bold"
            />
            <button type="submit" disabled={!isian.trim()} className="w-full py-4 rounded-2xl bg-emerald-500 text-slate-950 text-xl font-black disabled:opacity-50 cursor-pointer">
              Kirim jawaban
            </button>
          </form>
        ) : (
          <div className="grid gap-3">
            {s.opsi.map((o) => (
              <TombolOpsi
                key={o.id}
                huruf={o.huruf}
                teks={o.teks}
                dipilih={pilihan === o.id}
                disabled={pilihan !== null}
                onClick={() => {
                  setPilihan(o.id);
                  arena.jawab({ opsiId: o.id }).then(() => setPilihan(null));
                }}
              />
            ))}
          </div>
        )}
      </div>
    );
  } else if (arena.soal) {
    isi = (
      <Panel>
        <div className="text-5xl">⏰</div>
        <h2 className="text-2xl font-black">Waktu habis</h2>
        <p className="text-slate-300">Tunggu guru membuka jawaban…</p>
      </Panel>
    );
  } else {
    isi = (
      <Panel warna="bg-slate-900 border-emerald-500/60">
        <div className="text-5xl">🙌</div>
        <h2 className="text-2xl font-black">Kamu sudah bergabung!</h2>
        <p className="text-slate-300">{arena.sesi?.nama}</p>
        <span className="inline-block px-4 py-1.5 rounded-full font-black" style={{ backgroundColor: tim.bg, color: tim.fg }}>
          {tim.ikon} Tim {tim.nama}{saya?.kapten && arena.sesi?.template === 'rebut_sawah' ? ' · 👑 Kapten' : ''}
        </span>
        <p className="text-slate-400">Lihat papan. Permainan dimulai saat guru menekan Mulai.</p>
      </Panel>
    );
  }

  return (
    <MainLayout
      judul={`Room ${kodeRoom}`}
      kembaliKe="/main/beranda"
      kanan={
        saya && (
          <span className="flex items-center gap-2 text-sm font-black">
            <span
              className={`w-2.5 h-2.5 rounded-full ${arena.koneksi === 'terhubung' ? 'bg-emerald-400' : 'bg-rose-400 animate-pulse'}`}
              title={arena.koneksi}
              aria-label={`Koneksi ${arena.koneksi}`}
            />
            <span className="px-2.5 py-1 rounded-full" style={{ backgroundColor: tim.bg, color: tim.fg }}>
              {(saya.poin || 0).toLocaleString('id-ID')} poin
            </span>
          </span>
        )
      }
    >
      {arena.koneksi === 'terputus' && arena.sesi && (
        <p role="status" className="rounded-xl bg-amber-950/60 border border-amber-600 text-amber-100 px-4 py-2 text-sm font-semibold">
          {arena.pesan}
        </p>
      )}
      {isi}
      {arena.pesanAksi && (
        <p role="alert" className="rounded-xl bg-rose-950/60 border border-rose-700 text-rose-200 px-4 py-2.5 font-semibold">
          {arena.pesanAksi}
        </p>
      )}
    </MainLayout>
  );
}

function sesiEliminasi(sesi) {
  return sesi?.template === 'speed_clash' && sesi?.mode === 'arena';
}

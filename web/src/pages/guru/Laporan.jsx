import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import KondisiHalaman from '../../components/ui/KondisiHalaman';
import { inputClass } from '../../components/ui/FormField';
import { usePengaturan } from '../../context/PengaturanContext';
import { ambilDaftarKelas, ambilLaporanKelas, ambilLaporanSesi } from '../../services/api';
import { formatTanggal, infoTim, NAMA_MODE, NAMA_TEMPLATE } from '../../theme/tokens';

const MEDALI = ['🥇', '🥈', '🥉'];
const RENTANG = [
  { label: '90–100', min: 90, max: 100, warna: 'bg-emerald-500' },
  { label: '80–89', min: 80, max: 89, warna: 'bg-teal-400' },
  { label: '70–79', min: 70, max: 79, warna: 'bg-amber-400' },
  { label: '60–69', min: 60, max: 69, warna: 'bg-orange-400' },
  { label: '< 60', min: 0, max: 59, warna: 'bg-rose-500' },
];

const rata = (arr) =>
  arr.length ? Math.round(arr.reduce((a, b) => a + Number(b || 0), 0) / arr.length) : 0;

function unduhCsv(sesi, peserta, kkm) {
  const baris = [
    ['Peringkat', 'Nama', 'NIS', 'Tim', 'Benar', 'Nilai', 'Poin', 'Status'],
    ...peserta.map((p, i) => [
      i + 1,
      p.nama,
      p.nis,
      infoTim(p.tim).nama,
      p.benar,
      p.nilai,
      p.poin,
      p.nilai >= kkm ? 'Tuntas' : 'Remedial',
    ]),
  ];
  const isi = baris
    .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(';'))
    .join('\n');
  const blob = new Blob(['\ufeff' + isi], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Laporan ${sesi.nama} - ${sesi.kelas_nama}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function Laporan() {
  const { pengaturan } = usePengaturan();
  const kkm = Number(pengaturan.kkm) || 75;
  const [params, setParams] = useSearchParams();
  const sesiAwalRef = useRef(params.get('sesi'));

  const [daftarKelas, setDaftarKelas] = useState([]);
  const [kelasId, setKelasId] = useState('');
  const [lapKelas, setLapKelas] = useState(null);
  const [lapSesi, setLapSesi] = useState(null);

  const [memuatAwal, setMemuatAwal] = useState(true);
  const [memuatKelas, setMemuatKelas] = useState(false);
  const [memuatSesi, setMemuatSesi] = useState(false);
  const [error, setError] = useState('');

  const [cari, setCari] = useState('');
  const [urut, setUrut] = useState('poin');
  const [statusF, setStatusF] = useState('Semua');

  const muatAwal = useCallback(async () => {
    setMemuatAwal(true);
    setError('');
    try {
      const kelasList = await ambilDaftarKelas();
      setDaftarKelas(kelasList);

      const targetSesi = sesiAwalRef.current;
      if (targetSesi) {
        const ls = await ambilLaporanSesi(targetSesi);
        setLapSesi(ls);
        setKelasId(String(ls.sesi.kelas_id));
      } else if (kelasList.length > 0) {
        setKelasId(String(kelasList[0].id));
      }
    } catch (err) {
      setError(err.message || 'Gagal memuat laporan');
    } finally {
      setMemuatAwal(false);
    }
  }, []);

  useEffect(() => {
    muatAwal();
  }, [muatAwal]);

  const muatLaporanKelas = useCallback(async (id) => {
    if (!id) {
      setLapKelas(null);
      return;
    }
    setMemuatKelas(true);
    setError('');
    try {
      const lk = await ambilLaporanKelas(id);
      setLapKelas(lk);

      const sesiSelesai = lk.sesi || [];
      const targetSesi = sesiAwalRef.current;
      sesiAwalRef.current = null;
      if (targetSesi && sesiSelesai.some((s) => String(s.id) === String(targetSesi))) {
        const ls = await ambilLaporanSesi(targetSesi);
        setLapSesi(ls);
      } else if (sesiSelesai.length > 0) {
        const ls = await ambilLaporanSesi(sesiSelesai[0].id);
        setLapSesi(ls);
      } else {
        setLapSesi(null);
      }
    } catch (err) {
      setError(err.message || 'Gagal memuat laporan kelas');
    } finally {
      setMemuatKelas(false);
    }
  }, []);

  useEffect(() => {
    if (!memuatAwal && kelasId) {
      muatLaporanKelas(kelasId);
    }
  }, [memuatAwal, kelasId, muatLaporanKelas]);

  const pilihSesi = async (id) => {
    setParams(id ? { sesi: String(id) } : {});
    if (!id) {
      setLapSesi(null);
      return;
    }
    setMemuatSesi(true);
    try {
      const ls = await ambilLaporanSesi(id);
      setLapSesi(ls);
    } catch (err) {
      setError(err.message || 'Gagal memuat detail sesi');
    } finally {
      setMemuatSesi(false);
    }
  };

  const pesertaSesi = useMemo(() => lapSesi?.peserta || [], [lapSesi]);
  const peringkat = useMemo(
    () => new Map(pesertaSesi.map((p, i) => [p.siswa_id, i + 1])),
    [pesertaSesi]
  );

  const tabelPeserta = useMemo(() => {
    const q = cari.toLowerCase();
    return pesertaSesi
      .filter((p) => p.nama.toLowerCase().includes(q) || String(p.nis).includes(q))
      .filter((p) =>
        statusF === 'Semua' ? true : statusF === 'Tuntas' ? p.nilai >= kkm : p.nilai < kkm
      )
      .sort((a, b) =>
        urut === 'nama'
          ? a.nama.localeCompare(b.nama)
          : urut === 'nilai'
          ? b.nilai - a.nilai
          : b.poin - a.poin
      );
  }, [pesertaSesi, cari, statusF, urut, kkm]);

  if (memuatAwal || error || daftarKelas.length === 0) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Laporan</h1>
        <KondisiHalaman
          memuat={memuatAwal}
          error={error}
          kosong={!memuatAwal && !error && daftarKelas.length === 0}
          pesanKosong="Belum ada kelas. Buat kelas dan jalankan sesi untuk melihat laporan."
          teksAksiKosong="Buka Kelas & siswa"
          toAksiKosong="/guru/kelas"
          onCobaLagi={muatAwal}
        />
      </div>
    );
  }

  const nilaiSemua = pesertaSesi.map((p) => Number(p.nilai || 0));
  const jmlTuntas = nilaiSemua.filter((n) => n >= kkm).length;
  const persenTuntas = pesertaSesi.length ? Math.round((jmlTuntas / pesertaSesi.length) * 100) : 0;
  const terbaik = pesertaSesi[0];
  const distribusi = RENTANG.map((r) => ({
    ...r,
    jumlah: nilaiSemua.filter((n) => n >= r.min && n <= r.max).length,
  }));
  const maksDistribusi = Math.max(1, ...distribusi.map((d) => d.jumlah));
  const maksTim = Math.max(1, ...((lapSesi?.tim || []).map((t) => Number(t.poin || 0))));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Laporan hasil belajar</h1>
          <p className="text-sm text-slate-500">
            Rekap kelas, level Bloom, dan detail nilai siswa per sesi. KKM: <b>{kkm}</b>
          </p>
        </div>
        {lapSesi && (
          <div className="flex gap-2 print:hidden">
            <Button variant="outline" onClick={() => unduhCsv(lapSesi.sesi, pesertaSesi, kkm)}>
              ⬇️ Unduh CSV
            </Button>
            <Button onClick={() => window.print()}>🖨️ Cetak</Button>
          </div>
        )}
      </div>

      {/* Filter kelas & sesi */}
      <Card className="print:hidden">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
          <label className="block">
            <span className="block font-medium text-slate-700 mb-1">Kelas</span>
            <select
              value={kelasId}
              onChange={(e) => {
                setKelasId(e.target.value);
                setParams({});
              }}
              className={inputClass()}
            >
              {daftarKelas.map((k) => (
                <option key={k.id} value={String(k.id)}>
                  {k.nama} ({k.tahun_ajaran})
                </option>
              ))}
            </select>
          </label>
          <label className="block sm:col-span-2">
            <span className="block font-medium text-slate-700 mb-1">Sesi selesai</span>
            <select
              value={lapSesi?.sesi?.id ? String(lapSesi.sesi.id) : ''}
              onChange={(e) => pilihSesi(e.target.value)}
              disabled={!lapKelas?.sesi?.length}
              className={inputClass()}
            >
              {!lapKelas?.sesi?.length ? (
                <option value="">Belum ada sesi selesai di kelas ini</option>
              ) : (
                lapKelas.sesi.map((s) => (
                  <option key={s.id} value={String(s.id)}>
                    {s.nama} · {NAMA_TEMPLATE[s.template] || s.template} · {formatTanggal(s.selesai_at || s.jadwal)}
                  </option>
                ))
              )}
            </select>
          </label>
        </div>
      </Card>

      {memuatKelas ? (
        <KondisiHalaman memuat />
      ) : lapKelas && (
        <>
          {/* Ringkasan Kelas */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl p-4 shadow-sm flex items-center gap-3">
              <span className="w-12 h-12 rounded-xl grid place-items-center text-xl bg-indigo-100">👥</span>
              <div>
                <div className="text-xs text-slate-500">Siswa di kelas</div>
                <div className="text-2xl font-bold">{lapKelas.ringkasan.jumlah_siswa}</div>
                <div className="text-xs text-slate-500">{lapKelas.kelas.nama}</div>
              </div>
            </div>
            <div className="bg-white rounded-2xl p-4 shadow-sm flex items-center gap-3">
              <span className="w-12 h-12 rounded-xl grid place-items-center text-xl bg-amber-100">🎮</span>
              <div>
                <div className="text-xs text-slate-500">Sesi selesai</div>
                <div className="text-2xl font-bold">{lapKelas.ringkasan.sesi_selesai}</div>
                <div className="text-xs text-slate-500">riwayat game</div>
              </div>
            </div>
            <div className="bg-white rounded-2xl p-4 shadow-sm flex items-center gap-3">
              <span className="w-12 h-12 rounded-xl grid place-items-center text-xl bg-teal-100">📝</span>
              <div>
                <div className="text-xs text-slate-500">Total jawaban</div>
                <div className="text-2xl font-bold">{lapKelas.ringkasan.jumlah_jawaban}</div>
                <div className="text-xs text-slate-500">tercatat server</div>
              </div>
            </div>
            <div className="bg-white rounded-2xl p-4 shadow-sm flex items-center gap-3">
              <span className="w-12 h-12 rounded-xl grid place-items-center text-xl bg-emerald-100">🎯</span>
              <div>
                <div className="text-xs text-slate-500">Akurasi kelas</div>
                <div className="text-2xl font-bold">
                  {lapKelas.ringkasan.akurasi === null ? '–' : `${lapKelas.ringkasan.akurasi}%`}
                </div>
                <div className="text-xs text-slate-500">semua jawaban</div>
              </div>
            </div>
          </div>

          {/* Akurasi per Level Bloom + Soal Tersulit (Miskonsepsi) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card title="Akurasi per level Bloom (kelas)">
              {lapKelas.bloom.length === 0 ? (
                <p className="text-sm text-slate-500 py-6 text-center">Belum ada jawaban tercatat.</p>
              ) : (
                <div className="flex items-end gap-2 h-40" role="img" aria-label="Grafik akurasi per level Bloom">
                  {lapKelas.bloom.map((b) => (
                    <div key={b.bloom} className="flex-1 flex flex-col items-center justify-end h-full">
                      <span className="text-xs font-semibold mb-1">{b.persen_benar}%</span>
                      <div
                        className={`w-full rounded-t ${
                          b.persen_benar >= 70
                            ? 'bg-emerald-400'
                            : b.persen_benar >= 50
                            ? 'bg-amber-400'
                            : 'bg-rose-400'
                        }`}
                        style={{ height: `${Math.max(b.persen_benar, 4)}%` }}
                      />
                      <span className="text-xs font-bold mt-1">{b.bloom}</span>
                      <span className="text-[10px] text-slate-400">{b.jumlah_jawaban} jwb</span>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card title="Soal tersulit & indikasi miskonsepsi">
              {lapKelas.soal_sulit.length === 0 ? (
                <p className="text-sm text-slate-500 py-6 text-center">Belum ada data soal sulit.</p>
              ) : (
                <ul className="space-y-3 text-sm">
                  {lapKelas.soal_sulit.map((q) => (
                    <li key={q.soal_id} className="border-b border-slate-100 pb-2.5 last:border-0 last:pb-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-medium text-slate-800">{q.teks}</div>
                        <span className="shrink-0 px-2 py-0.5 rounded bg-rose-100 text-rose-700 text-xs font-bold">
                          {q.akurasi}% benar
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 mt-1 flex flex-wrap gap-3">
                        <span>Level {q.bloom}</span>
                        <span>{q.jumlah_jawaban} jawaban</span>
                        {Number(q.yakin_tapi_salah) > 0 && (
                          <span className="text-amber-700 font-semibold">
                            ⚠️ {q.yakin_tapi_salah} yakin tapi salah (indikasi miskonsepsi)
                          </span>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </>
      )}

      {/* Detail Sesi Terpilih */}
      {memuatSesi ? (
        <KondisiHalaman memuat />
      ) : !lapSesi ? (
        <Card>
          <p className="text-center text-slate-500 py-10 text-sm">
            Belum ada sesi yang selesai untuk kelas ini. Selesaikan satu sesi untuk melihat rincian peringkat siswa.
          </p>
        </Card>
      ) : (
        <>
          <section className="rounded-2xl p-5 bg-gradient-to-r from-indigo-600 to-violet-500 text-white flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-indigo-100 text-sm">{lapSesi.sesi.kuis_judul}</p>
              <h2 className="text-xl sm:text-2xl font-bold">{lapSesi.sesi.nama}</h2>
              <p className="text-sm text-indigo-100 mt-1">
                {lapSesi.sesi.kelas_nama} · {NAMA_TEMPLATE[lapSesi.sesi.template] || lapSesi.sesi.template} ·{' '}
                {NAMA_MODE[lapSesi.sesi.mode] || lapSesi.sesi.mode} · {lapSesi.jumlah_soal} soal ·{' '}
                {formatTanggal(lapSesi.sesi.selesai_at || lapSesi.sesi.jadwal)}
              </p>
            </div>
            {terbaik && (
              <div className="bg-white/20 rounded-xl px-4 py-3 text-sm">
                <div className="text-indigo-100">Juara sesi</div>
                <div className="font-bold text-lg">🏆 {terbaik.nama}</div>
                <div className="text-indigo-100">
                  Nilai {terbaik.nilai} · Poin {Number(terbaik.poin).toLocaleString('id-ID')}
                </div>
              </div>
            )}
          </section>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl p-4 shadow-sm flex items-center gap-3">
              <span className="w-12 h-12 rounded-xl grid place-items-center text-xl bg-indigo-100">👥</span>
              <div>
                <div className="text-xs text-slate-500">Peserta sesi</div>
                <div className="text-2xl font-bold">{pesertaSesi.length}</div>
                <div className="text-xs text-slate-500">siswa ikut bermain</div>
              </div>
            </div>
            <div className="bg-white rounded-2xl p-4 shadow-sm flex items-center gap-3">
              <span className="w-12 h-12 rounded-xl grid place-items-center text-xl bg-amber-100">📈</span>
              <div>
                <div className="text-xs text-slate-500">Rata-rata nilai</div>
                <div className="text-2xl font-bold">{rata(nilaiSemua)}</div>
                <div className="text-xs text-slate-500">dari {lapSesi.jumlah_soal} soal</div>
              </div>
            </div>
            <div className="bg-white rounded-2xl p-4 shadow-sm flex items-center gap-3">
              <span className="w-12 h-12 rounded-xl grid place-items-center text-xl bg-emerald-100">⭐</span>
              <div>
                <div className="text-xs text-slate-500">Tertinggi / terendah</div>
                <div className="text-2xl font-bold">
                  {`${Math.max(0, ...nilaiSemua)} / ${nilaiSemua.length ? Math.min(...nilaiSemua) : 0}`}
                </div>
                <div className="text-xs text-slate-500">nilai siswa</div>
              </div>
            </div>
            <div className="bg-white rounded-2xl p-4 shadow-sm flex items-center gap-3">
              <span className="w-12 h-12 rounded-xl grid place-items-center text-xl bg-teal-100">✅</span>
              <div>
                <div className="text-xs text-slate-500">Ketuntasan</div>
                <div className="text-2xl font-bold">{persenTuntas}%</div>
                <div className="text-xs text-slate-500">
                  {jmlTuntas} siswa ≥ KKM {kkm}
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <Card title="Peringkat peserta sesi" className="xl:col-span-2">
              <div className="flex flex-wrap gap-2 mb-3 text-sm print:hidden">
                <input
                  type="search"
                  value={cari}
                  onChange={(e) => setCari(e.target.value)}
                  placeholder="Cari nama / NIS…"
                  aria-label="Cari siswa"
                  className={`${inputClass()} flex-1 min-w-40`}
                />
                <select
                  value={statusF}
                  onChange={(e) => setStatusF(e.target.value)}
                  aria-label="Filter ketuntasan"
                  className={`${inputClass()} !w-auto`}
                >
                  <option>Semua</option>
                  <option>Tuntas</option>
                  <option>Belum tuntas</option>
                </select>
                <select
                  value={urut}
                  onChange={(e) => setUrut(e.target.value)}
                  aria-label="Urutkan"
                  className={`${inputClass()} !w-auto`}
                >
                  <option value="poin">Urut: poin</option>
                  <option value="nilai">Urut: nilai</option>
                  <option value="nama">Urut: nama</option>
                </select>
              </div>

              <div className="overflow-x-auto max-h-[480px] overflow-y-auto print:max-h-none">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-white text-left text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="py-2 pr-2">#</th>
                      <th className="py-2 pr-2">Siswa</th>
                      <th className="py-2 pr-2">Tim</th>
                      <th className="py-2 pr-2 text-center">Benar</th>
                      <th className="py-2 pr-2 text-center">Nilai</th>
                      <th className="py-2 pr-2 text-right">Poin</th>
                      <th className="py-2 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tabelPeserta.map((p) => {
                      const rank = peringkat.get(p.siswa_id);
                      const tim = infoTim(p.tim);
                      return (
                        <tr key={p.siswa_id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                          <td className="py-2 pr-2 font-semibold">{MEDALI[rank - 1] ?? rank}</td>
                          <td className="py-2 pr-2">
                            <div className="font-medium">{p.nama}</div>
                            <div className="text-xs text-slate-500">NIS {p.nis}</div>
                          </td>
                          <td className="py-2 pr-2">
                            <span
                              className="inline-block px-2 py-0.5 rounded-full text-xs font-semibold"
                              style={{ backgroundColor: tim.bg, color: tim.fg }}
                            >
                              {tim.nama}
                            </span>
                          </td>
                          <td className="py-2 pr-2 text-center">
                            {p.benar}/{lapSesi.jumlah_soal}
                          </td>
                          <td className="py-2 pr-2 text-center font-bold">{p.nilai}</td>
                          <td className="py-2 pr-2 text-right tabular-nums">
                            {Number(p.poin).toLocaleString('id-ID')}
                          </td>
                          <td className="py-2 text-right">
                            <span
                              className={`px-2 py-0.5 rounded text-xs font-semibold ${
                                p.nilai >= kkm
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : 'bg-rose-100 text-rose-700'
                              }`}
                            >
                              {p.nilai >= kkm ? 'Tuntas' : 'Remedial'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                    {tabelPeserta.length === 0 && (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-slate-500">
                          Tidak ada siswa yang cocok.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Card>

            <div className="space-y-6">
              <Card title="Sebaran nilai">
                <ul className="space-y-2 text-sm">
                  {distribusi.map((d) => (
                    <li key={d.label} className="flex items-center gap-2">
                      <span className="w-14 shrink-0 text-slate-600">{d.label}</span>
                      <div className="flex-1 h-5 bg-slate-100 rounded">
                        <div
                          className={`h-full rounded ${d.warna}`}
                          style={{ width: `${(d.jumlah / maksDistribusi) * 100}%` }}
                        />
                      </div>
                      <span className="w-8 text-right font-semibold">{d.jumlah}</span>
                    </li>
                  ))}
                </ul>
              </Card>

              <Card title="Klasemen tim">
                <ul className="space-y-3 text-sm">
                  {(lapSesi.tim || []).map((t, i) => {
                    const tim = infoTim(t.tim);
                    return (
                      <li key={t.tim}>
                        <div className="flex justify-between font-medium mb-1">
                          <span>
                            {MEDALI[i] ?? `${i + 1}.`} {tim.nama}{' '}
                            <span className="text-xs text-slate-500">({t.anggota} siswa)</span>
                          </span>
                          <span className="tabular-nums">{Number(t.poin).toLocaleString('id-ID')}</span>
                        </div>
                        <div className="h-2 bg-slate-100 rounded overflow-hidden">
                          <div
                            className="h-full rounded"
                            style={{
                              width: `${(Number(t.poin || 0) / maksTim) * 100}%`,
                              backgroundColor: tim.bg,
                            }}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </Card>

              {(lapSesi.petak || []).length > 0 && (
                <Card title="Petak sawah per tim">
                  <ul className="space-y-2 text-sm">
                    {lapSesi.petak.map((pt) => {
                      const tim = infoTim(pt.tim);
                      return (
                        <li key={pt.tim} className="flex items-center justify-between">
                          <span
                            className="px-2.5 py-0.5 rounded-full text-xs font-semibold"
                            style={{ backgroundColor: tim.bg, color: tim.fg }}
                          >
                            {tim.ikon} {tim.nama}
                          </span>
                          <span className="text-xs text-slate-600">
                            <b>{pt.jumlah_petak}</b> petak · <b>{pt.nilai}</b> poin sawah
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </Card>
              )}
            </div>
          </div>

          <Card
            title="Analisis per soal"
            action={<span className="text-xs text-slate-500">% siswa menjawab benar</span>}
          >
            <div className="flex items-end gap-1 sm:gap-2 h-40" role="img" aria-label="Grafik persentase jawaban benar per soal">
              {(lapSesi.per_soal || []).map((q) => {
                const persen = Number(q.persen_benar || 0);
                return (
                  <div key={q.soal_id} className="flex-1 flex flex-col items-center justify-end h-full">
                    <span className="text-[10px] sm:text-xs text-slate-600 mb-1">{persen}%</span>
                    <div
                      className={`w-full rounded-t ${
                        persen >= 70 ? 'bg-emerald-400' : persen >= 50 ? 'bg-amber-400' : 'bg-rose-400'
                      }`}
                      style={{ height: `${Math.max(persen, 3)}%` }}
                      title={`Soal ${q.nomor} (${q.bloom}): ${persen}% benar`}
                    />
                    <span className="text-xs text-slate-500 mt-1">{q.nomor}</span>
                  </div>
                );
              })}
            </div>
          </Card>
        </>
      )}

      {/* Riwayat sesi kelas & peringkat siswa kelas */}
      {lapKelas && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 print:hidden">
          <Card title={`Riwayat sesi selesai (${lapKelas.kelas.nama})`}>
            {lapKelas.sesi.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">Belum ada sesi selesai.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-left text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="py-2 pr-2">Sesi</th>
                      <th className="py-2 pr-2 text-center">Peserta</th>
                      <th className="py-2 pr-2 text-center">Akurasi</th>
                      <th className="py-2" />
                    </tr>
                  </thead>
                  <tbody>
                    {lapKelas.sesi.map((s) => {
                      const aktif = String(s.id) === String(lapSesi?.sesi?.id);
                      return (
                        <tr key={s.id} className={`border-b border-slate-100 last:border-0 ${aktif ? 'bg-indigo-50' : ''}`}>
                          <td className="py-2 pr-2">
                            <div className="font-medium">{s.nama}</div>
                            <div className="text-xs text-slate-500">{s.kuis_judul}</div>
                          </td>
                          <td className="py-2 pr-2 text-center">{s.peserta}</td>
                          <td className="py-2 pr-2 text-center font-semibold">
                            {s.akurasi === null ? '–' : `${s.akurasi}%`}
                          </td>
                          <td className="py-2 text-right">
                            <Button
                              variant="ghost"
                              className="!px-0"
                              disabled={aktif}
                              onClick={() => {
                                pilihSesi(s.id);
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }}
                            >
                              {aktif ? 'Ditampilkan' : 'Lihat'}
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card title={`Peringkat siswa (${lapKelas.kelas.nama})`}>
            {lapKelas.siswa.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">Belum ada siswa di kelas ini.</p>
            ) : (
              <div className="overflow-x-auto max-h-80 overflow-y-auto">
                <table className="w-full text-sm">
                  <thead className="text-left text-slate-500 border-b border-slate-200 sticky top-0 bg-white">
                    <tr>
                      <th className="py-2 pr-2">Siswa</th>
                      <th className="py-2 pr-2">Tim</th>
                      <th className="py-2 pr-2 text-center">Akurasi</th>
                      <th className="py-2 text-right">Poin</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lapKelas.siswa.map((sw) => {
                      const tim = infoTim(sw.tim);
                      return (
                        <tr key={sw.id} className="border-b border-slate-100 last:border-0">
                          <td className="py-2 pr-2">
                            <div className="font-medium">{sw.nama}</div>
                            <div className="text-xs text-slate-500">NIS {sw.nis}</div>
                          </td>
                          <td className="py-2 pr-2">
                            <span
                              className="inline-block px-2 py-0.5 rounded-full text-xs font-semibold"
                              style={{ backgroundColor: tim.bg, color: tim.fg }}
                            >
                              {tim.nama}
                            </span>
                          </td>
                          <td className="py-2 pr-2 text-center">
                            {sw.akurasi === null ? '–' : `${sw.akurasi}%`}
                          </td>
                          <td className="py-2 text-right font-semibold tabular-nums">
                            {Number(sw.poin || 0).toLocaleString('id-ID')}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}

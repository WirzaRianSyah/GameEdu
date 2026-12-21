import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import HeroBanner from '../../components/dashboard/HeroBanner';
import StatCard from '../../components/dashboard/StatCard';
import GameModeCard from '../../components/dashboard/GameModeCard';
import NotificationList from '../../components/dashboard/NotificationList';
import SoalTable from '../../components/soal/SoalTable';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import KondisiHalaman from '../../components/ui/KondisiHalaman';
import { useAuth } from '../../context/AuthContext';
import { usePengaturan } from '../../context/PengaturanContext';
import {
  ambilDaftarKelas,
  ambilDaftarKuis,
  ambilDaftarSesi,
  ambilLaporanKelas,
  ambilLaporanSesi,
  ambilSiswaKelas,
  ambilSoal,
} from '../../services/api';
import { formatTanggal, infoTim, LEVEL_BLOOM, NAMA_TEMPLATE, urlSmartboard } from '../../theme/tokens';

const WARNA_LEVEL = {
  C1: 'bg-sky-400',
  C2: 'bg-emerald-400',
  C3: 'bg-amber-400',
  C4: 'bg-orange-400',
  C5: 'bg-rose-400',
  C6: 'bg-purple-400',
};

const STATUS_SESI = {
  berlangsung: { label: 'Berlangsung', kelas: 'bg-teal-100 text-teal-800' },
  terjadwal: { label: 'Terjadwal', kelas: 'bg-indigo-100 text-indigo-700' },
};

const MODE_GAME = [
  {
    kode: 'SC',
    nama: 'Speed Clash',
    ket: 'Tercepat menjawab benar dapat poin tertinggi · C1–C2',
    warna: 'bg-orange-100 text-orange-700',
  },
  {
    kode: 'RS',
    nama: 'Rebut Sawah',
    ket: 'Tim merebut petak papan 5×5 di smartboard · C2–C3',
    warna: 'bg-emerald-100 text-emerald-700',
  },
];

export default function Dashboard() {
  const { guru } = useAuth();
  const { pengaturan } = usePengaturan();
  const kkm = Number(pengaturan.kkm) || 75;

  const [memuat, setMemuat] = useState(true);
  const [error, setError] = useState('');
  const [data, setData] = useState({
    kuis: [],
    soal: [],
    sesi: [],
    kelas: [],
    siswaSemua: [],
    akurasiRata: null,
    hasilTerakhir: null,
  });

  const muat = useCallback(async () => {
    setMemuat(true);
    setError('');
    try {
      const [kuis, soal, sesi, kelas] = await Promise.all([
        ambilDaftarKuis(),
        ambilSoal(),
        ambilDaftarSesi(),
        ambilDaftarKelas(),
      ]);

      const [siswaPerKelas, laporanPerKelas] = await Promise.all([
        Promise.all(kelas.map((k) => ambilSiswaKelas(k.id).then((list) => list.map((s) => ({ ...s, kelas_nama: k.nama }))))),
        Promise.all(kelas.map((k) => ambilLaporanKelas(k.id).catch(() => null))),
      ]);

      const siswaSemua = siswaPerKelas.flat();
      const nilaiAkurasi = laporanPerKelas
        .map((l) => l?.ringkasan?.akurasi)
        .filter((a) => a !== null && a !== undefined);
      const akurasiRata = nilaiAkurasi.length
        ? Math.round(nilaiAkurasi.reduce((a, b) => a + Number(b), 0) / nilaiAkurasi.length)
        : null;

      const sesiSelesai = sesi.filter((s) => s.status === 'selesai');
      let hasilTerakhir = null;
      if (sesiSelesai.length > 0) {
        const terakhir = sesiSelesai[0];
        const lapSesi = await ambilLaporanSesi(terakhir.id).catch(() => null);
        if (lapSesi) {
          const peserta = lapSesi.peserta || [];
          const nilaiArr = peserta.map((p) => Number(p.nilai || 0));
          const rataNilai = nilaiArr.length
            ? Math.round(nilaiArr.reduce((a, b) => a + b, 0) / nilaiArr.length)
            : 0;
          const jmlTuntas = nilaiArr.filter((n) => n >= kkm).length;
          const tuntas = nilaiArr.length ? Math.round((jmlTuntas / nilaiArr.length) * 100) : 0;
          hasilTerakhir = { sesi: terakhir, rata: rataNilai, tuntas };
        }
      }

      setData({ kuis, soal, sesi, kelas, siswaSemua, akurasiRata, hasilTerakhir });
    } catch (err) {
      setError(err.message || 'Gagal memuat beranda');
    } finally {
      setMemuat(false);
    }
  }, [kkm]);

  useEffect(() => {
    muat();
  }, [muat]);

  if (memuat || error) {
    return (
      <div className="space-y-6">
        <HeroBanner nama={guru?.nama || 'Guru'} />
        <KondisiHalaman memuat={memuat} error={error} onCobaLagi={muat} />
      </div>
    );
  }

  const { kuis, soal, sesi, kelas, siswaSemua, akurasiRata, hasilTerakhir } = data;

  const perLevel = LEVEL_BLOOM.map((l) => ({
    level: l,
    jumlah: soal.filter((s) => s.bloom === l).length,
  }));
  const maksLevel = Math.max(1, ...perLevel.map((l) => l.jumlah));
  const hots = perLevel
    .filter((l) => ['C4', 'C5', 'C6'].includes(l.level))
    .reduce((a, l) => a + l.jumlah, 0);
  const persenHots = soal.length ? Math.round((hots / soal.length) * 100) : 0;

  const sesiAktif = sesi
    .filter((s) => s.status === 'berlangsung' || s.status === 'terjadwal')
    .sort((a, b) => (a.status === 'berlangsung' ? -1 : 0) - (b.status === 'berlangsung' ? -1 : 0));
  const berlangsung = sesi.filter((s) => s.status === 'berlangsung');

  const totalSiswaDariKelas = kelas.reduce((a, k) => a + Number(k.jumlah_siswa || 0), 0);
  const belumLogin = siswaSemua.filter((s) => !s.login_terakhir).length;
  const teraktif = [...siswaSemua].sort((a, b) => Number(b.xp || 0) - Number(a.xp || 0)).slice(0, 5);

  const notifikasi = [
    ...(pengaturan.notifSesi
      ? [
          ...berlangsung.map((s) => ({
            ikon: '🟢',
            judul: `${s.nama} sedang berlangsung`,
            ket: `${s.kelas_nama} · kode ${s.kode_room}`,
          })),
          ...(sesiAktif.find((s) => s.status === 'terjadwal')
            ? [
                {
                  ikon: '📅',
                  judul: 'Sesi terjadwal berikutnya',
                  ket: `${sesiAktif.find((s) => s.status === 'terjadwal').nama} · ${formatTanggal(
                    sesiAktif.find((s) => s.status === 'terjadwal').jadwal
                  )}`,
                },
              ]
            : []),
        ]
      : []),
    ...(pengaturan.notifSiswa && belumLogin > 0
      ? [{ ikon: '⚠️', judul: `${belumLogin} siswa belum login`, ket: 'Cek di menu Kelas & siswa' }]
      : []),
    ...(pengaturan.notifSoal && soal.length > 0 && persenHots < 30
      ? [{ ikon: '⭐', judul: 'Soal HOTS masih sedikit', ket: `Baru ${persenHots}% soal level C4–C6` }]
      : []),
  ];

  return (
    <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
      <div className="xl:col-span-3 space-y-6">
        <HeroBanner nama={guru?.nama || 'Guru'} />

        {/* Statistik utama */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            icon="📚"
            judul="Kuis & soal"
            ket={`${kuis.length} kuis · ${hots} soal HOTS`}
            nilai={soal.length}
            persen={persenHots}
          />
          <StatCard
            icon="🎮"
            judul="Sesi game"
            ket={`${sesiAktif.length} aktif / terjadwal`}
            nilai={sesi.length}
          />
          <StatCard
            icon="👥"
            judul="Siswa"
            ket={`di ${kelas.length} kelas`}
            nilai={totalSiswaDariKelas}
          />
          <StatCard
            icon="📈"
            judul="Akurasi rata-rata"
            ket={`semua kelas · KKM ${kkm}`}
            nilai={akurasiRata === null ? '–' : `${akurasiRata}%`}
            persen={akurasiRata ?? 0}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Sesi berlangsung & terjadwal */}
          <Card
            title="Sesi berlangsung & terjadwal"
            action={
              <Button to="/guru/sesi" variant="ghost" className="!px-0">
                Semua sesi →
              </Button>
            }
          >
            {sesiAktif.length === 0 ? (
              <div className="py-6 text-center space-y-2">
                <p className="text-sm text-slate-500">Belum ada sesi berlangsung atau terjadwal.</p>
                <Button to="/guru/sesi/buat" variant="outline">
                  + Buat sesi
                </Button>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 text-sm">
                {sesiAktif.slice(0, 4).map((s) => (
                  <li key={s.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium truncate">{s.nama}</span>
                        <span
                          className={`shrink-0 px-2 py-0.5 rounded text-[11px] font-semibold ${
                            STATUS_SESI[s.status]?.kelas || 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {STATUS_SESI[s.status]?.label || s.status}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {s.kelas_nama} · {NAMA_TEMPLATE[s.template] || s.template} ·{' '}
                        {s.jadwal ? formatTanggal(s.jadwal) : `Kode ${s.kode_room}`}
                      </div>
                    </div>
                    <a
                      href={urlSmartboard(s)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 px-3 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700"
                    >
                      Buka di smartboard
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {/* Sebaran level Bloom */}
          <Card
            title="Sebaran level soal"
            action={
              <Button to="/guru/soal" variant="ghost" className="!px-0">
                Bank soal →
              </Button>
            }
          >
            {soal.length === 0 ? (
              <div className="py-6 text-center space-y-2">
                <p className="text-sm text-slate-500">Belum ada soal di bank soal.</p>
                <Button to="/guru/soal/tambah" variant="outline">
                  + Tambah soal
                </Button>
              </div>
            ) : (
              <div className="flex items-end gap-2 h-32" role="img" aria-label="Grafik jumlah soal per level Bloom">
                {perLevel.map((l) => (
                  <div key={l.level} className="flex-1 flex flex-col items-center justify-end h-full">
                    <span className="text-xs font-semibold mb-1">{l.jumlah}</span>
                    <div
                      className={`w-full rounded-t ${WARNA_LEVEL[l.level]}`}
                      style={{ height: `${Math.max((l.jumlah / maksLevel) * 100, 3)}%` }}
                    />
                    <span className="mt-1">
                      <Badge>{l.level}</Badge>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Hasil sesi terakhir */}
          <Card
            title="Hasil sesi terakhir"
            action={
              <Button to="/guru/laporan" variant="ghost" className="!px-0">
                Laporan →
              </Button>
            }
          >
            {hasilTerakhir ? (
              <div className="text-sm">
                <div className="font-semibold">{hasilTerakhir.sesi.nama}</div>
                <div className="text-xs text-slate-500 mb-3">
                  {hasilTerakhir.sesi.kelas_nama} · {formatTanggal(hasilTerakhir.sesi.selesai_at || hasilTerakhir.sesi.jadwal)}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-slate-50 rounded-xl p-3">
                    <div className="text-xs text-slate-500">Rata-rata nilai</div>
                    <div className="text-2xl font-bold">{hasilTerakhir.rata}</div>
                  </div>
                  <div className="bg-slate-50 rounded-xl p-3">
                    <div className="text-xs text-slate-500">Tuntas (≥ {kkm})</div>
                    <div className="text-2xl font-bold">{hasilTerakhir.tuntas}%</div>
                  </div>
                </div>
                <Link
                  to={`/guru/laporan?sesi=${hasilTerakhir.sesi.id}`}
                  className="inline-block mt-3 text-indigo-600 font-semibold hover:underline"
                >
                  Lihat detail nilai siswa →
                </Link>
              </div>
            ) : (
              <p className="text-sm text-slate-500 py-6 text-center">Belum ada sesi yang selesai.</p>
            )}
          </Card>

          {/* 5 siswa XP tertinggi */}
          <Card
            title="5 siswa XP tertinggi"
            action={
              <Button to="/guru/kelas" variant="ghost" className="!px-0">
                Kelas →
              </Button>
            }
          >
            {teraktif.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">Belum ada data siswa.</p>
            ) : (
              <ol className="space-y-2 text-sm">
                {teraktif.map((s, i) => {
                  const tim = infoTim(s.tim_default);
                  return (
                    <li key={s.id} className="flex items-center gap-3">
                      <span className="w-6 text-center" aria-hidden="true">
                        {['🥇', '🥈', '🥉'][i] ?? `${i + 1}.`}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="font-medium truncate">{s.nama}</div>
                        <div className="text-xs text-slate-500">
                          {s.kelas_nama} ·{' '}
                          <span
                            className="inline-block px-1.5 py-0.5 rounded text-[11px] font-semibold"
                            style={{ backgroundColor: tim.bg, color: tim.fg }}
                          >
                            {tim.nama}
                          </span>
                        </div>
                      </div>
                      <span className="font-semibold tabular-nums">
                        {Number(s.xp || 0).toLocaleString('id-ID')} XP
                      </span>
                    </li>
                  );
                })}
              </ol>
            )}
          </Card>
        </div>

        <Card
          title="Soal terbaru"
          action={
            <Button to="/guru/soal/tambah" variant="ghost" className="!px-0">
              + Tambah soal
            </Button>
          }
        >
          <SoalTable soal={[...soal].reverse().slice(0, 5)} />
        </Card>
      </div>

      <div className="space-y-4">
        <NotificationList
          items={notifikasi.length ? notifikasi : [{ ikon: '🎉', judul: 'Tidak ada notifikasi', ket: 'Semua beres' }]}
        />
        <div className="space-y-4">
          {MODE_GAME.map((g) => (
            <GameModeCard key={g.kode} {...g} />
          ))}
        </div>
        <Card title="Tips hari ini">
          <p className="text-sm text-slate-600">
            Campur level Bloom: mulai C1–C2 untuk pemanasan, lalu naikkan ke C3–C4.
          </p>
        </Card>
      </div>
    </div>
  );
}

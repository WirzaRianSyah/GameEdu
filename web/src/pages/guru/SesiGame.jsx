import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Modal from '../../components/ui/Modal';
import Button from '../../components/ui/Button';
import Toast from '../../components/ui/Toast';
import KondisiHalaman from '../../components/ui/KondisiHalaman';
import { ambilDaftarSesi, hapusSesi, simpanSesi, ubahSesi } from '../../services/api';
import { formatTanggal, NAMA_MODE, NAMA_TEMPLATE, urlSmartboard } from '../../theme/tokens';

const TABS = [
  { key: 'semua', label: 'Semua' },
  { key: 'berlangsung', label: 'Berlangsung' },
  { key: 'terjadwal', label: 'Terjadwal' },
  { key: 'draf', label: 'Draf' },
  { key: 'selesai', label: 'Selesai' },
];

const STATUS = {
  berlangsung: { label: 'Berlangsung', pill: 'bg-teal-100 text-teal-800' },
  terjadwal: { label: 'Terjadwal', pill: 'bg-indigo-100 text-indigo-700' },
  selesai: { label: 'Selesai', pill: 'bg-slate-100 text-slate-600' },
  draf: { label: 'Draf', pill: 'bg-orange-100 text-orange-700' },
};

const TONE = {
  teal: 'bg-teal-100 text-teal-800',
  blue: 'bg-indigo-100 text-indigo-700',
  orange: 'bg-orange-100 text-orange-600',
};

function StatCard({ angka, judul, ket, tone }) {
  return (
    <div className="flex items-center gap-4 bg-white rounded-3xl px-5 py-5 shadow-sm">
      <span className={`w-14 h-14 rounded-2xl grid place-items-center text-2xl font-medium ${TONE[tone]}`}>
        {angka}
      </span>
      <div>
        <b className="block font-medium">{judul}</b>
        <span className="text-xs text-slate-500">{ket}</span>
      </div>
    </div>
  );
}

export default function SesiGame() {
  const navigate = useNavigate();
  const location = useLocation();

  const [sesi, setSesi] = useState([]);
  const [tab, setTab] = useState('semua');
  const [memuat, setMemuat] = useState(true);
  const [error, setError] = useState('');
  const [prosesId, setProsesId] = useState(null);
  const [konfirmasiHapus, setKonfirmasiHapus] = useState(null);
  const [menghapus, setMenghapus] = useState(false);
  const [toast, setToast] = useState(() =>
    location.state?.pesan ? { pesan: location.state.pesan, tipe: 'sukses' } : null
  );

  const muat = useCallback(async () => {
    setMemuat(true);
    setError('');
    try {
      const data = await ambilDaftarSesi();
      setSesi(data);
    } catch (err) {
      setError(err.message || 'Gagal memuat daftar sesi');
    } finally {
      setMemuat(false);
    }
  }, []);

  useEffect(() => {
    muat();
  }, [muat]);

  const hitung = (k) => (k === 'semua' ? sesi.length : sesi.filter((s) => s.status === k).length);
  const tampil = useMemo(
    () => (tab === 'semua' ? sesi : sesi.filter((s) => s.status === tab)),
    [sesi, tab]
  );

  const mulaiSekarang = async (s) => {
    setProsesId(s.id);
    try {
      const terbaru = await ubahSesi(s.id, { status: 'berlangsung' });
      window.open(urlSmartboard(terbaru), '_blank', 'noopener,noreferrer');
      setToast({ pesan: `Sesi "${s.nama}" dimulai`, tipe: 'sukses' });
      await muat();
    } catch (err) {
      setToast({ pesan: err.message || 'Gagal memulai sesi', tipe: 'gagal' });
    } finally {
      setProsesId(null);
    }
  };

  const duplikat = async (s) => {
    setProsesId(s.id);
    try {
      await simpanSesi({
        nama: `${s.nama} (salinan)`.slice(0, 100),
        kuis_id: s.kuis_id,
        kelas_id: s.kelas_id,
        template: s.template,
        mode: s.mode,
        status: 'draf',
      });
      setToast({ pesan: 'Sesi berhasil diduplikasi sebagai draf', tipe: 'sukses' });
      await muat();
    } catch (err) {
      setToast({ pesan: err.message || 'Gagal menduplikasi sesi', tipe: 'gagal' });
    } finally {
      setProsesId(null);
    }
  };

  const eksekusiHapus = async () => {
    if (!konfirmasiHapus) return;
    setMenghapus(true);
    try {
      await hapusSesi(konfirmasiHapus.id);
      setToast({ pesan: 'Sesi berhasil dihapus', tipe: 'sukses' });
      setKonfirmasiHapus(null);
      await muat();
    } catch (err) {
      setToast({ pesan: err.message || 'Gagal menghapus sesi', tipe: 'gagal' });
    } finally {
      setMenghapus(false);
    }
  };

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-medium">Sesi game</h1>
          <p className="text-sm text-slate-500 mt-1">
            Sesi = kuis + template game + kelas + jadwal. Buka sesi di smartboard saat pelajaran dimulai.
          </p>
        </div>
        <Link
          to="/guru/sesi/buat"
          className="px-5 py-3 rounded-2xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700
                     focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
        >
          + Buat sesi
        </Link>
      </header>

      <KondisiHalaman
        memuat={memuat}
        error={error}
        kosong={!memuat && !error && sesi.length === 0}
        pesanKosong="Belum ada sesi game. Buat sesi pertama untuk mulai bermain bersama kelas."
        teksAksiKosong="+ Buat sesi pertama"
        toAksiKosong="/guru/sesi/buat"
        onCobaLagi={muat}
      />

      {!memuat && !error && sesi.length > 0 && (
        <>
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard angka={hitung('berlangsung')} judul="Berlangsung" ket="Sedang dimainkan" tone="teal" />
            <StatCard angka={hitung('terjadwal')} judul="Terjadwal" ket="Akan datang" tone="blue" />
            <StatCard angka={hitung('draf')} judul="Draf" ket="Belum dijadwalkan" tone="orange" />
          </section>

          <div className="flex flex-wrap gap-2">
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`px-4 py-2 rounded-full text-xs border cursor-pointer ${
                  tab === t.key
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-800 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {t.label} ({hitung(t.key)})
              </button>
            ))}
          </div>

          <div className="bg-white rounded-3xl overflow-x-auto shadow-sm">
            <table className="w-full min-w-[960px] text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-500 border-b border-slate-100">
                  <th className="font-normal px-4 py-4">Sesi</th>
                  <th className="font-normal px-3 py-4">Template</th>
                  <th className="font-normal px-3 py-4">Kelas</th>
                  <th className="font-normal px-3 py-4">Kode Room</th>
                  <th className="font-normal px-3 py-4">Jadwal</th>
                  <th className="font-normal px-3 py-4">Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {tampil.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                      Belum ada sesi di tab ini.
                    </td>
                  </tr>
                )}
                {tampil.map((s) => {
                  const st = STATUS[s.status] ?? STATUS.draf;
                  const sedangProses = prosesId === s.id;
                  const bisaEdit = s.status !== 'selesai' && s.status !== 'berlangsung';

                  return (
                    <tr key={s.id} className="border-b border-slate-100 last:border-0">
                      <td className="px-4 py-4 max-w-[230px]">
                        <b className="block font-semibold">{s.nama}</b>
                        <span className="text-[11px] text-slate-500 leading-snug block mt-1">
                          {[s.kuis_judul, `mode ${NAMA_MODE[s.mode] || s.mode}`, `${s.jumlah_soal ?? 0} soal`]
                            .filter(Boolean)
                            .join(' · ')}
                        </span>
                      </td>
                      <td className="px-3 py-4">
                        <span
                          className={`inline-block px-3 py-1 rounded-full text-[11px] font-medium whitespace-nowrap ${
                            s.template === 'speed_clash'
                              ? 'bg-orange-100 text-orange-800'
                              : 'bg-lime-100 text-lime-800'
                          }`}
                        >
                          {NAMA_TEMPLATE[s.template] || s.template}
                        </span>
                      </td>
                      <td className="px-3 py-4">{s.kelas_nama}</td>
                      <td className="px-3 py-4 font-mono font-bold text-slate-800">{s.kode_room}</td>
                      <td className="px-3 py-4 text-xs text-slate-600">{formatTanggal(s.jadwal)}</td>
                      <td className="px-3 py-4">
                        <span className={`inline-block px-3 py-1 rounded-full text-[11px] font-medium ${st.pill}`}>
                          {st.label}
                        </span>
                      </td>
                      <td className="px-3 py-4">
                        <div className="flex justify-end gap-1.5">
                          {(s.status === 'draf' || s.status === 'terjadwal') && (
                            <button
                              type="button"
                              disabled={sedangProses}
                              onClick={() => mulaiSekarang(s)}
                              className="px-3.5 py-2 rounded-xl text-xs whitespace-nowrap bg-indigo-100 text-indigo-700 hover:bg-indigo-200 font-semibold cursor-pointer disabled:opacity-50"
                            >
                              {sedangProses ? 'Memulai…' : 'Mulai sekarang'}
                            </button>
                          )}

                          {s.status === 'berlangsung' && (
                            <a
                              href={urlSmartboard(s)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3.5 py-2 rounded-xl text-xs whitespace-nowrap bg-teal-600 text-white hover:bg-teal-700 font-semibold"
                            >
                              Buka di smartboard
                            </a>
                          )}

                          {s.status === 'selesai' && (
                            <button
                              type="button"
                              onClick={() => navigate(`/guru/laporan?sesi=${s.id}`)}
                              className="px-3.5 py-2 rounded-xl text-xs whitespace-nowrap bg-indigo-100 text-indigo-700 hover:bg-indigo-200 font-semibold cursor-pointer"
                            >
                              Lihat laporan
                            </button>
                          )}

                          {bisaEdit && (
                            <button
                              type="button"
                              onClick={() => navigate(`/guru/sesi/buat?edit=${s.id}`)}
                              className="px-3.5 py-2 rounded-xl text-xs border border-slate-200 hover:bg-slate-50 cursor-pointer"
                            >
                              Edit
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={sedangProses}
                            onClick={() => duplikat(s)}
                            className="px-3.5 py-2 rounded-xl text-xs border border-slate-200 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
                          >
                            Duplikat
                          </button>

                          <button
                            type="button"
                            onClick={() => setKonfirmasiHapus(s)}
                            className="px-3.5 py-2 rounded-xl text-xs border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                          >
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      <Modal
        terbuka={Boolean(konfirmasiHapus)}
        judul="Hapus sesi game?"
        onTutup={() => setKonfirmasiHapus(null)}
      >
        <p className="text-sm text-slate-600">
          Yakin ingin menghapus sesi <b className="text-slate-900">{konfirmasiHapus?.nama}</b>? Seluruh data peserta dan jawabannya ikut terhapus.
        </p>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={() => setKonfirmasiHapus(null)}>
            Batal
          </Button>
          <Button type="button" variant="danger" disabled={menghapus} onClick={eksekusiHapus}>
            {menghapus ? 'Menghapus…' : 'Ya, hapus'}
          </Button>
        </div>
      </Modal>

      <Toast pesan={toast?.pesan} tipe={toast?.tipe} onTutup={() => setToast(null)} />
    </div>
  );
}

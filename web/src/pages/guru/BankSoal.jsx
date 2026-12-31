import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Toast from '../../components/ui/Toast';
import KondisiHalaman from '../../components/ui/KondisiHalaman';
import { inputClass } from '../../components/ui/FormField';
import {
  ambilDaftarKuis,
  ambilKuis,
  hapusKuis,
  hapusSoal,
  simpanKuis,
  ubahKuis,
} from '../../services/api';
import { DAFTAR_MAPEL, LEVEL_BLOOM, NAMA_KESULITAN, NAMA_TIPE_SOAL } from '../../theme/tokens';

const formKuisKosong = {
  id: null,
  judul: '',
  mapel: 'Matematika',
  bab: '',
  kelas_sasaran: 'XI',
  status: 'draf',
};

function kodeSingkatKuis(judul = '') {
  return (
    judul
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((k) => k[0])
      .join('')
      .toUpperCase() || 'KS'
  );
}

export default function BankSoal() {
  const navigate = useNavigate();
  const location = useLocation();

  const [daftarKuis, setDaftarKuis] = useState([]);
  const [kuisTerpilihId, setKuisTerpilihId] = useState(location.state?.kuisId || null);
  const [kuisDetail, setKuisDetail] = useState(null);

  const [memuatKuis, setMemuatKuis] = useState(true);
  const [memuatDetail, setMemuatDetail] = useState(false);
  const [errorKuis, setErrorKuis] = useState('');
  const [errorDetail, setErrorDetail] = useState('');

  // Filter kuis
  const [cariKuis, setCariKuis] = useState('');
  const [mapelAktif, setMapelAktif] = useState('Semua');

  // Filter soal di dalam kuis terpilih
  const [cariSoal, setCariSoal] = useState('');
  const [filterBloom, setFilterBloom] = useState('Semua');
  const [filterTipe, setFilterTipe] = useState('Semua');
  const [filterKesulitan, setFilterKesulitan] = useState('Semua');

  // Modal kuis (tambah / edit) & modal konfirmasi hapus
  const [modalKuis, setModalKuis] = useState(false);
  const [formKuis, setFormKuis] = useState(formKuisKosong);
  const [menyimpanKuis, setMenyimpanKuis] = useState(false);
  const [konfirmasiHapus, setKonfirmasiHapus] = useState(null); // { jenis: 'kuis' | 'soal', id, label }
  const [menghapus, setMenghapus] = useState(false);

  const [toast, setToast] = useState(() =>
    location.state?.pesan ? { pesan: location.state.pesan, tipe: 'sukses' } : null
  );

  const tampilToast = (pesan, tipe = 'sukses') => setToast({ pesan, tipe });

  const muatDaftarKuis = useCallback(async () => {
    setMemuatKuis(true);
    setErrorKuis('');
    try {
      const list = await ambilDaftarKuis();
      setDaftarKuis(list);
      setKuisTerpilihId((prev) => {
        if (prev && list.some((k) => Number(k.id) === Number(prev))) return prev;
        return list[0]?.id ?? null;
      });
    } catch (err) {
      setErrorKuis(err.message || 'Gagal memuat daftar kuis');
    } finally {
      setMemuatKuis(false);
    }
  }, []);

  const muatDetailKuis = useCallback(async (id) => {
    if (!id) {
      setKuisDetail(null);
      return;
    }
    setMemuatDetail(true);
    setErrorDetail('');
    try {
      const detail = await ambilKuis(id);
      setKuisDetail(detail);
    } catch (err) {
      setErrorDetail(err.message || 'Gagal memuat detail soal');
    } finally {
      setMemuatDetail(false);
    }
  }, []);

  useEffect(() => {
    muatDaftarKuis();
  }, [muatDaftarKuis]);

  useEffect(() => {
    muatDetailKuis(kuisTerpilihId);
  }, [kuisTerpilihId, muatDetailKuis]);

  const daftarMapel = useMemo(() => {
    const unik = Array.from(new Set(daftarKuis.map((k) => k.mapel).filter(Boolean)));
    return ['Semua', ...unik];
  }, [daftarKuis]);

  const kuisTersaring = useMemo(() => {
    const q = cariKuis.toLowerCase();
    return daftarKuis.filter((k) => {
      const cocokCari =
        k.judul.toLowerCase().includes(q) ||
        (k.mapel || '').toLowerCase().includes(q) ||
        (k.bab || '').toLowerCase().includes(q);
      const cocokMapel = mapelAktif === 'Semua' || k.mapel === mapelAktif;
      return cocokCari && cocokMapel;
    });
  }, [daftarKuis, cariKuis, mapelAktif]);

  const soalKuisAktif = useMemo(() => {
    const list = kuisDetail?.soal || [];
    const q = cariSoal.toLowerCase();
    return list.filter((s) => {
      const cocokCari = !q || s.teks.toLowerCase().includes(q);
      const cocokBloom = filterBloom === 'Semua' || s.bloom === filterBloom;
      const cocokTipe = filterTipe === 'Semua' || s.tipe === filterTipe;
      const cocokSulit = filterKesulitan === 'Semua' || s.kesulitan === filterKesulitan;
      return cocokCari && cocokBloom && cocokTipe && cocokSulit;
    });
  }, [kuisDetail, cariSoal, filterBloom, filterTipe, filterKesulitan]);

  const bukaTambahKuis = () => {
    setFormKuis(formKuisKosong);
    setModalKuis(true);
  };

  const bukaEditKuis = (kuis) => {
    setFormKuis({
      id: kuis.id,
      judul: kuis.judul || '',
      mapel: kuis.mapel || 'Matematika',
      bab: kuis.bab || '',
      kelas_sasaran: kuis.kelas_sasaran || 'XI',
      status: kuis.status || 'draf',
    });
    setModalKuis(true);
  };

  const submitKuis = async (e) => {
    e.preventDefault();
    if (!formKuis.judul.trim()) {
      tampilToast('Judul kuis wajib diisi', 'gagal');
      return;
    }
    setMenyimpanKuis(true);
    try {
      const payload = {
        judul: formKuis.judul.trim(),
        mapel: formKuis.mapel,
        bab: formKuis.bab.trim() || formKuis.judul.trim(),
        kelas_sasaran: formKuis.kelas_sasaran.trim() || 'XI',
        status: formKuis.status,
      };
      if (formKuis.id) {
        await ubahKuis(formKuis.id, payload);
        tampilToast('Kuis berhasil diperbarui');
      } else {
        const baru = await simpanKuis(payload);
        setKuisTerpilihId(baru.id);
        tampilToast('Kuis baru berhasil dibuat');
      }
      setModalKuis(false);
      await muatDaftarKuis();
      if (formKuis.id && Number(formKuis.id) === Number(kuisTerpilihId)) {
        await muatDetailKuis(formKuis.id);
      }
    } catch (err) {
      tampilToast(err.message || 'Gagal menyimpan kuis', 'gagal');
    } finally {
      setMenyimpanKuis(false);
    }
  };

  const eksekusiHapus = async () => {
    if (!konfirmasiHapus) return;
    setMenghapus(true);
    try {
      if (konfirmasiHapus.jenis === 'kuis') {
        await hapusKuis(konfirmasiHapus.id);
        tampilToast('Kuis berhasil dihapus');
        if (Number(kuisTerpilihId) === Number(konfirmasiHapus.id)) {
          setKuisTerpilihId(null);
        }
        await muatDaftarKuis();
      } else {
        await hapusSoal(konfirmasiHapus.id);
        tampilToast('Soal berhasil dihapus');
        await Promise.all([muatDaftarKuis(), muatDetailKuis(kuisTerpilihId)]);
      }
      setKonfirmasiHapus(null);
    } catch (err) {
      tampilToast(err.message || 'Gagal menghapus data', 'gagal');
    } finally {
      setMenghapus(false);
    }
  };

  const kuisAktifRingkas = daftarKuis.find((k) => Number(k.id) === Number(kuisTerpilihId));

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Bank soal</h1>
          <p className="text-sm text-slate-500">
            Kuis adalah kumpulan soal per bab. Satu kuis bisa dipakai di banyak sesi game.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            to={kuisTerpilihId ? `/guru/soal/tambah?kuis=${kuisTerpilihId}` : '/guru/soal/tambah'}
            variant="secondary"
          >
            + Tambah soal
          </Button>
          <Button type="button" onClick={bukaTambahKuis}>
            + Kuis baru
          </Button>
        </div>
      </div>

      <KondisiHalaman
        memuat={memuatKuis}
        error={errorKuis}
        kosong={!memuatKuis && !errorKuis && daftarKuis.length === 0}
        pesanKosong="Belum ada kuis. Buat kuis pertama untuk mulai mengisi soal."
        teksAksiKosong="+ Buat kuis pertama"
        onAksiKosong={bukaTambahKuis}
        onCobaLagi={muatDaftarKuis}
      />

      {!memuatKuis && !errorKuis && daftarKuis.length > 0 && (
        <>
          {/* Filter Cari + Chip Mapel */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="w-full md:w-72">
              <label htmlFor="cari-kuis" className="sr-only">
                Cari kuis atau bab
              </label>
              <input
                id="cari-kuis"
                type="search"
                placeholder="Cari kuis, mapel, atau bab..."
                value={cariKuis}
                onChange={(e) => setCariKuis(e.target.value)}
                className={inputClass()}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {daftarMapel.map((mapel) => {
                const aktif = mapelAktif === mapel;
                return (
                  <button
                    key={mapel}
                    type="button"
                    onClick={() => setMapelAktif(mapel)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                      aktif
                        ? 'bg-slate-900 text-white'
                        : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {mapel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Grid Kartu Kuis */}
          {kuisTersaring.length === 0 ? (
            <Card>
              <p className="text-center text-sm text-slate-500 py-8">Tidak ada kuis yang cocok dengan filter.</p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {kuisTersaring.map((kuis) => {
                const terpilih = Number(kuisTerpilihId) === Number(kuis.id);
                return (
                  <div
                    key={kuis.id}
                    className={`bg-white rounded-2xl p-4 border transition flex flex-col justify-between gap-4 ${
                      terpilih ? 'border-indigo-600 ring-2 ring-indigo-100' : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 font-bold text-xs flex items-center justify-center shrink-0">
                          {kodeSingkatKuis(kuis.judul)}
                        </div>
                        <div className="min-w-0">
                          <h2 className="font-bold text-slate-900 text-sm truncate">{kuis.judul}</h2>
                          <p className="text-xs text-slate-500 truncate">
                            {kuis.mapel} · Kelas {kuis.kelas_sasaran}
                          </p>
                          {kuis.bab && <p className="text-[11px] text-slate-400 truncate">{kuis.bab}</p>}
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-700">{kuis.jumlah_soal ?? 0} soal</span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-semibold ${
                            kuis.status === 'siap'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {kuis.status === 'siap' ? 'Siap' : 'Draf'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setKuisTerpilihId(kuis.id)}
                        className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold transition cursor-pointer ${
                          terpilih
                            ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        Lihat soal
                      </button>
                      <button
                        type="button"
                        onClick={() => bukaEditKuis(kuis)}
                        className="py-2 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setKonfirmasiHapus({ jenis: 'kuis', id: kuis.id, label: kuis.judul })}
                        aria-label={`Hapus kuis ${kuis.judul}`}
                        className="py-2 px-2.5 rounded-xl border border-rose-200 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Panel Detail Soal dalam Kuis Terpilih */}
          {kuisTerpilihId && (
            <Card>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Soal dalam kuis: {kuisDetail?.judul || kuisAktifRingkas?.judul}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {(kuisDetail || kuisAktifRingkas)?.mapel} · Kelas{' '}
                    {(kuisDetail || kuisAktifRingkas)?.kelas_sasaran} · {kuisDetail?.soal?.length ?? 0} soal
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => navigate(`/guru/sesi/buat?kuis=${kuisTerpilihId}`)}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition cursor-pointer"
                  >
                    Pakai di sesi
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/guru/soal/tambah?kuis=${kuisTerpilihId}`)}
                    className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition cursor-pointer"
                  >
                    + Tambah soal ke kuis
                  </button>
                </div>
              </div>

              {/* Pencarian & filter soal */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 mb-4 text-sm">
                <input
                  type="search"
                  placeholder="Cari teks soal…"
                  value={cariSoal}
                  onChange={(e) => setCariSoal(e.target.value)}
                  aria-label="Cari teks soal"
                  className={inputClass()}
                />
                <select
                  value={filterBloom}
                  onChange={(e) => setFilterBloom(e.target.value)}
                  aria-label="Filter level Bloom"
                  className={inputClass()}
                >
                  <option value="Semua">Semua Bloom</option>
                  {LEVEL_BLOOM.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
                <select
                  value={filterTipe}
                  onChange={(e) => setFilterTipe(e.target.value)}
                  aria-label="Filter tipe soal"
                  className={inputClass()}
                >
                  <option value="Semua">Semua tipe</option>
                  <option value="pg">Pilihan ganda</option>
                  <option value="bs">Benar / Salah</option>
                  <option value="isian">Isian singkat</option>
                </select>
                <select
                  value={filterKesulitan}
                  onChange={(e) => setFilterKesulitan(e.target.value)}
                  aria-label="Filter kesulitan"
                  className={inputClass()}
                >
                  <option value="Semua">Semua kesulitan</option>
                  <option value="mudah">Mudah</option>
                  <option value="sedang">Sedang</option>
                  <option value="sulit">Sulit</option>
                </select>
              </div>

              {memuatDetail ? (
                <p className="py-8 text-center text-sm text-slate-500">Memuat…</p>
              ) : errorDetail ? (
                <div className="py-6 text-center space-y-2">
                  <p className="text-sm text-rose-600">{errorDetail}</p>
                  <Button type="button" variant="outline" onClick={() => muatDetailKuis(kuisTerpilihId)}>
                    Coba lagi
                  </Button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs text-slate-500">
                        <th className="py-2.5 pr-3 font-semibold">No</th>
                        <th className="py-2.5 px-3 font-semibold">Soal</th>
                        <th className="py-2.5 px-3 font-semibold">Bloom</th>
                        <th className="py-2.5 px-3 font-semibold">Tipe</th>
                        <th className="py-2.5 px-3 font-semibold">Kesulitan</th>
                        <th className="py-2.5 px-3 font-semibold">Durasi</th>
                        <th className="py-2.5 pl-3 text-right font-semibold">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {soalKuisAktif.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-xs text-slate-500">
                            {(kuisDetail?.soal || []).length === 0
                              ? 'Belum ada soal pada kuis ini. Klik "+ Tambah soal ke kuis" untuk menambahkan.'
                              : 'Tidak ada soal yang cocok dengan filter.'}
                          </td>
                        </tr>
                      ) : (
                        soalKuisAktif.map((item, idx) => (
                          <tr key={item.id} className="hover:bg-slate-50/70">
                            <td className="py-3 pr-3 text-slate-500">{idx + 1}</td>
                            <td className="py-3 px-3 text-slate-800 font-medium">{item.teks}</td>
                            <td className="py-3 px-3">
                              <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-xs font-semibold">
                                {item.bloom}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-slate-600 text-xs">
                              {NAMA_TIPE_SOAL[item.tipe] || item.tipe}
                            </td>
                            <td className="py-3 px-3 text-slate-600 text-xs">
                              {NAMA_KESULITAN[item.kesulitan] || item.kesulitan}
                            </td>
                            <td className="py-3 px-3 text-slate-500 text-xs">{item.durasi_detik} dtk</td>
                            <td className="py-3 pl-3 text-right text-xs whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => navigate(`/guru/soal/${item.id}/edit`)}
                                className="text-indigo-600 hover:underline mr-3 cursor-pointer"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setKonfirmasiHapus({ jenis: 'soal', id: item.id, label: item.teks })
                                }
                                className="text-rose-600 hover:underline cursor-pointer"
                              >
                                Hapus
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          )}
        </>
      )}

      {/* Modal Tambah / Edit Kuis */}
      <Modal
        terbuka={modalKuis}
        judul={formKuis.id ? 'Edit kuis' : 'Buat kuis baru'}
        onTutup={() => setModalKuis(false)}
      >
        <form onSubmit={submitKuis} className="space-y-3">
          <div>
            <label htmlFor="kuis-judul" className="block text-xs font-semibold text-slate-700 mb-1">
              Judul kuis *
            </label>
            <input
              id="kuis-judul"
              type="text"
              required
              maxLength={150}
              placeholder="Contoh: Bab 4 · Matriks"
              value={formKuis.judul}
              onChange={(e) => setFormKuis({ ...formKuis, judul: e.target.value })}
              className={inputClass()}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="kuis-mapel" className="block text-xs font-semibold text-slate-700 mb-1">
                Mapel
              </label>
              <select
                id="kuis-mapel"
                value={formKuis.mapel}
                onChange={(e) => setFormKuis({ ...formKuis, mapel: e.target.value })}
                className={inputClass()}
              >
                {DAFTAR_MAPEL.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="kuis-kelas" className="block text-xs font-semibold text-slate-700 mb-1">
                Kelas sasaran
              </label>
              <input
                id="kuis-kelas"
                type="text"
                maxLength={10}
                placeholder="XI"
                value={formKuis.kelas_sasaran}
                onChange={(e) => setFormKuis({ ...formKuis, kelas_sasaran: e.target.value })}
                className={inputClass()}
              />
            </div>
          </div>

          <div>
            <label htmlFor="kuis-bab" className="block text-xs font-semibold text-slate-700 mb-1">
              Bab / materi
            </label>
            <input
              id="kuis-bab"
              type="text"
              maxLength={60}
              placeholder="Bab 4 · Matriks"
              value={formKuis.bab}
              onChange={(e) => setFormKuis({ ...formKuis, bab: e.target.value })}
              className={inputClass()}
            />
          </div>

          <div>
            <label htmlFor="kuis-status" className="block text-xs font-semibold text-slate-700 mb-1">
              Status
            </label>
            <select
              id="kuis-status"
              value={formKuis.status}
              onChange={(e) => setFormKuis({ ...formKuis, status: e.target.value })}
              className={inputClass()}
            >
              <option value="draf">Draf</option>
              <option value="siap">Siap</option>
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalKuis(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={menyimpanKuis}>
              {menyimpanKuis ? 'Menyimpan…' : 'Simpan kuis'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Konfirmasi Hapus */}
      <Modal
        terbuka={Boolean(konfirmasiHapus)}
        judul={konfirmasiHapus?.jenis === 'kuis' ? 'Hapus kuis?' : 'Hapus soal?'}
        onTutup={() => setKonfirmasiHapus(null)}
      >
        <p className="text-sm text-slate-600">
          Yakin ingin menghapus{' '}
          <b className="text-slate-900">
            {konfirmasiHapus?.label?.slice(0, 80)}
            {(konfirmasiHapus?.label?.length || 0) > 80 ? '…' : ''}
          </b>
          ? Tindakan ini tidak bisa dibatalkan.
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

import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Button from '../../components/ui/Button';
import KondisiHalaman from '../../components/ui/KondisiHalaman';
import Toast from '../../components/ui/Toast';
import { usePengaturan } from '../../context/PengaturanContext';
import {
  ambilDaftarKelas,
  ambilDaftarKuis,
  ambilSesi,
  simpanSesi,
  ubahSesi,
} from '../../services/api';
import { NAMA_TEMPLATE, urlSmartboard } from '../../theme/tokens';

const TEMPLATE = [
  {
    kode: 'speed_clash',
    nama: 'Speed Clash',
    badge: 'MVP',
    aktif: true,
    ket: 'Tercepat menjawab benar dapat poin terbanyak. Buzzer di HP siswa.',
    meta: 'C1–C2 · individu',
  },
  {
    kode: 'rebut_sawah',
    nama: 'Rebut Sawah',
    badge: 'Bonus',
    aktif: true,
    ket: 'Tim merebut petak papan 5×5 di smartboard. Petak sulit bernilai lebih tinggi.',
    meta: 'C2–C3 · tim',
  },
  {
    kode: 'coin_wager',
    nama: 'Coin Wager',
    badge: 'Semester depan',
    aktif: false,
    ket: 'Siswa mempertaruhkan koin sesuai keyakinan sebelum jawaban dibuka.',
    meta: 'C4–C5 · metakognisi',
  },
];

const MODE_MAIN = [
  { kode: 'latihan', nama: 'Latihan', ket: 'semua siswa main sampai akhir' },
  { kode: 'arena', nama: 'Arena', ket: 'eliminasi + revival' },
];

// Format "2026-12-22 08:00:00" dari database -> "2026-12-22T08:00" untuk input datetime-local
function keDatetimeLocal(nilai) {
  if (!nilai) return '';
  return String(nilai).replace(' ', 'T').slice(0, 16);
}

export default function BuatSesi() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const editId = params.get('edit');
  const kuisUrl = params.get('kuis');
  const { pengaturan } = usePengaturan();

  const [daftarKelas, setDaftarKelas] = useState([]);
  const [daftarKuisSiap, setDaftarKuisSiap] = useState([]);
  const [namaDieditManual, setNamaDieditManual] = useState(Boolean(editId));
  const [memuat, setMemuat] = useState(true);
  const [errorMuat, setErrorMuat] = useState('');
  const [menyimpan, setMenyimpan] = useState(false);
  const [toast, setToast] = useState(null);

  const [form, setForm] = useState({
    kelas_id: '',
    kuis_id: '',
    nama: '',
    template: pengaturan.modeDefault === 'Territory Grid' ? 'rebut_sawah' : 'speed_clash',
    mode: 'arena',
    jadwal: '',
  });

  const buatNamaOtomatis = (template, kuisId, kuisList, kelasId, kelasList) => {
    const kuis = kuisList.find((k) => String(k.id) === String(kuisId));
    const kelas = kelasList.find((k) => String(k.id) === String(kelasId));
    const namaTpl = NAMA_TEMPLATE[template] || 'Speed Clash';
    const judul = kuis ? kuis.judul.split(' · ')[0] : 'Kuis';
    return `${namaTpl} ${judul}${kelas ? ` · ${kelas.nama}` : ''}`.slice(0, 100);
  };

  const muat = useCallback(async () => {
    setMemuat(true);
    setErrorMuat('');
    try {
      const [kelasList, kuisList] = await Promise.all([ambilDaftarKelas(), ambilDaftarKuis()]);
      const kuisSiap = kuisList.filter((k) => k.status === 'siap' && Number(k.jumlah_soal || 0) > 0);
      setDaftarKelas(kelasList);
      setDaftarKuisSiap(kuisSiap);

      if (editId) {
        const s = await ambilSesi(editId);
        setForm({
          kelas_id: String(s.kelas_id),
          kuis_id: String(s.kuis_id),
          nama: s.nama || '',
          template: s.template || 'speed_clash',
          mode: s.mode || 'arena',
          jadwal: keDatetimeLocal(s.jadwal),
        });
        setNamaDieditManual(true);
      } else {
        const defaultKelas = kelasList[0]?.id ? String(kelasList[0].id) : '';
        const cocokUrl = kuisSiap.find((k) => String(k.id) === String(kuisUrl));
        const defaultKuis = cocokUrl ? String(cocokUrl.id) : kuisSiap[0]?.id ? String(kuisSiap[0].id) : '';
        const defaultTemplate = pengaturan.modeDefault === 'Territory Grid' ? 'rebut_sawah' : 'speed_clash';

        setForm({
          kelas_id: defaultKelas,
          kuis_id: defaultKuis,
          nama: buatNamaOtomatis(defaultTemplate, defaultKuis, kuisSiap, defaultKelas, kelasList),
          template: defaultTemplate,
          mode: 'arena',
          jadwal: '',
        });
        setNamaDieditManual(false);
      }
    } catch (err) {
      setErrorMuat(err.message || 'Gagal memuat data sesi');
    } finally {
      setMemuat(false);
    }
  }, [editId, kuisUrl, pengaturan.modeDefault]);

  useEffect(() => {
    muat();
  }, [muat]);

  const set = (name, value) => {
    setForm((prev) => {
      const next = { ...prev, [name]: value };
      if (!namaDieditManual && ['template', 'kuis_id', 'kelas_id'].includes(name)) {
        next.nama = buatNamaOtomatis(
          next.template,
          next.kuis_id,
          daftarKuisSiap,
          next.kelas_id,
          daftarKelas
        );
      }
      return next;
    });
  };

  const kirim = async (aksi) => {
    // aksi: 'draf' | 'terjadwal' | 'smartboard'
    if (!form.kelas_id || !form.kuis_id) {
      setToast({ pesan: 'Pilih kelas dan kuis siap terlebih dahulu', tipe: 'gagal' });
      return;
    }
    if (!form.nama.trim()) {
      setToast({ pesan: 'Nama sesi wajib diisi', tipe: 'gagal' });
      return;
    }
    if (aksi === 'terjadwal' && !form.jadwal) {
      setToast({ pesan: 'Isi jadwal terlebih dahulu untuk menjadwalkan sesi', tipe: 'gagal' });
      return;
    }

    const payload = {
      nama: form.nama.trim(),
      kelas_id: Number(form.kelas_id),
      kuis_id: Number(form.kuis_id),
      template: form.template,
      mode: form.mode,
      jadwal: form.jadwal || null,
    };

    setMenyimpan(true);
    try {
      let hasil;
      if (editId) {
        const statusTarget = aksi === 'terjadwal' ? 'terjadwal' : undefined;
        hasil = await ubahSesi(editId, {
          ...payload,
          ...(statusTarget ? { status: statusTarget } : {}),
        });
      } else {
        const statusAwal = aksi === 'terjadwal' ? 'terjadwal' : 'draf';
        hasil = await simpanSesi({ ...payload, status: statusAwal });
      }

      if (aksi === 'smartboard') {
        const terbaru =
          hasil.status === 'berlangsung'
            ? hasil
            : await ubahSesi(hasil.id, { status: 'berlangsung' });
        window.open(urlSmartboard(terbaru), '_blank', 'noopener,noreferrer');
      }

      navigate('/guru/sesi', {
        state: {
          pesan:
            aksi === 'smartboard'
              ? `Sesi "${hasil.nama}" berjalan (kode ${hasil.kode_room})`
              : editId
              ? 'Sesi berhasil diperbarui'
              : `Sesi berhasil disimpan (kode ${hasil.kode_room})`,
        },
      });
    } catch (err) {
      setToast({ pesan: err.message || 'Gagal menyimpan sesi', tipe: 'gagal' });
    } finally {
      setMenyimpan(false);
    }
  };

  if (memuat || errorMuat || daftarKuisSiap.length === 0 || daftarKelas.length === 0) {
    return (
      <div className="max-w-4xl space-y-4">
        <Link to="/guru/sesi" className="text-sm text-indigo-700 hover:underline">
          ← Kembali ke sesi game
        </Link>
        <KondisiHalaman
          memuat={memuat}
          error={errorMuat}
          kosong={!memuat && !errorMuat && (daftarKuisSiap.length === 0 || daftarKelas.length === 0)}
          pesanKosong={
            daftarKelas.length === 0
              ? 'Belum ada kelas. Buat kelas dulu di menu Kelas & siswa.'
              : 'Belum ada kuis berstatus "Siap" yang memiliki soal. Ubah status kuis menjadi Siap di Bank Soal terlebih dahulu.'
          }
          teksAksiKosong={daftarKelas.length === 0 ? 'Buka Kelas & siswa' : 'Buka Bank Soal'}
          toAksiKosong={daftarKelas.length === 0 ? '/guru/kelas' : '/guru/soal'}
          onCobaLagi={muat}
        />
      </div>
    );
  }

  const kartu = 'bg-white rounded-2xl border border-slate-200 p-5';
  const label = 'block text-xs font-medium text-slate-600 mb-1.5';
  const input =
    'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm ' +
    'focus:outline-none focus:ring-2 focus:ring-indigo-500';

  const kuisDipilih = daftarKuisSiap.find((k) => String(k.id) === String(form.kuis_id));

  return (
    <div className="max-w-4xl space-y-5">
      <Link to="/guru/sesi" className="text-sm text-indigo-700 hover:underline">
        ← Kembali ke sesi game
      </Link>
      <h1 className="text-3xl font-bold text-slate-900">
        {editId ? 'Edit sesi game' : 'Buat sesi game'}
      </h1>

      {/* 1. Pilih kelas, kuis, nama & jadwal */}
      <section className={kartu}>
        <h2 className="font-semibold mb-3">1 · Pilih kelas, kuis & jadwal</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="kelas_id" className={label}>
              Kelas *
            </label>
            <select
              id="kelas_id"
              value={form.kelas_id}
              onChange={(e) => set('kelas_id', e.target.value)}
              className={input}
            >
              {daftarKelas.map((k) => (
                <option key={k.id} value={String(k.id)}>
                  {k.nama} ({k.jumlah_siswa ?? 0} siswa)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="kuis_id" className={label}>
              Kuis siap *
            </label>
            <select
              id="kuis_id"
              value={form.kuis_id}
              onChange={(e) => set('kuis_id', e.target.value)}
              className={input}
            >
              {daftarKuisSiap.map((k) => (
                <option key={k.id} value={String(k.id)}>
                  {k.judul} ({k.jumlah_soal} soal)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="nama" className={label}>
              Nama sesi *
            </label>
            <input
              id="nama"
              type="text"
              maxLength={100}
              value={form.nama}
              onChange={(e) => {
                setNamaDieditManual(true);
                setForm((f) => ({ ...f, nama: e.target.value }));
              }}
              placeholder="Contoh: Speed Clash Bab 3 · XI IPA 2"
              className={input}
            />
          </div>

          <div>
            <label htmlFor="jadwal" className={label}>
              Jadwal (opsional, wajib jika dijadwalkan)
            </label>
            <input
              id="jadwal"
              type="datetime-local"
              value={form.jadwal}
              onChange={(e) => set('jadwal', e.target.value)}
              className={input}
            />
          </div>
        </div>
      </section>

      {/* 2. Pilih template game */}
      <section className={kartu}>
        <h2 className="font-semibold mb-3">2 · Pilih template game</h2>
        <div role="radiogroup" aria-label="Template game" className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {TEMPLATE.map((t) => {
            const dipilih = form.template === t.kode;
            return (
              <label
                key={t.kode}
                className={`relative rounded-2xl border p-4 min-h-[140px] focus-within:ring-2 focus-within:ring-indigo-500 ${
                  !t.aktif
                    ? 'border-slate-200 opacity-60 cursor-not-allowed'
                    : dipilih
                    ? 'border-indigo-600 ring-2 ring-indigo-200 cursor-pointer'
                    : 'border-slate-200 hover:border-slate-300 cursor-pointer'
                }`}
              >
                <input
                  type="radio"
                  name="template"
                  value={t.kode}
                  className="sr-only"
                  checked={dipilih}
                  disabled={!t.aktif}
                  onChange={() => set('template', t.kode)}
                />
                <div className="flex items-start justify-between gap-2">
                  <b className="text-base">{t.nama}</b>
                  <span className="px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-800 text-[11px] font-medium whitespace-nowrap">
                    {t.badge}
                  </span>
                </div>
                <p className="text-sm text-slate-600 mt-2 leading-snug">{t.ket}</p>
                <p className="text-xs font-medium text-indigo-900 mt-3">{t.meta}</p>
              </label>
            );
          })}
        </div>
      </section>

      {/* 3. Mode permainan */}
      <section className={kartu}>
        <h2 className="font-semibold mb-3">3 · Mode permainan</h2>
        <div role="radiogroup" aria-label="Mode permainan" className="flex flex-wrap gap-3">
          {MODE_MAIN.map((m) => {
            const dipilih = form.mode === m.kode;
            return (
              <label
                key={m.kode}
                className={`px-5 py-3 rounded-xl text-sm cursor-pointer border focus-within:ring-2 focus-within:ring-indigo-500 ${
                  dipilih
                    ? 'bg-indigo-700 border-indigo-700 text-white font-semibold'
                    : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="mode"
                  value={m.kode}
                  className="sr-only"
                  checked={dipilih}
                  onChange={() => set('mode', m.kode)}
                />
                {m.nama} · {m.ket}
              </label>
            );
          })}
        </div>
      </section>

      {/* Bar ringkasan */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-slate-900 text-white px-6 py-5">
        <p className="text-sm">
          Siap:{' '}
          <b>
            {NAMA_TEMPLATE[form.template]} · mode {form.mode} · {kuisDipilih?.jumlah_soal || 0} soal{' '}
            {kuisDipilih?.judul || ''}
          </b>
        </p>
        <div className="flex flex-wrap gap-2.5">
          <Button
            type="button"
            variant="outline"
            disabled={menyimpan}
            onClick={() => kirim('draf')}
            className="border-slate-600 !text-white hover:!bg-slate-800"
          >
            {editId ? 'Simpan perubahan' : 'Simpan sebagai draf'}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={menyimpan}
            onClick={() => kirim('terjadwal')}
            className="border-indigo-400 bg-indigo-600 !text-white hover:bg-indigo-500"
          >
            Jadwalkan
          </Button>
          <button
            type="button"
            disabled={menyimpan}
            onClick={() => kirim('smartboard')}
            className="px-5 py-2.5 rounded-lg bg-orange-500 text-slate-900 text-sm font-semibold hover:bg-orange-400 cursor-pointer disabled:opacity-50"
          >
            {menyimpan ? 'Menyimpan…' : 'Tampilkan di smartboard'}
          </button>
        </div>
      </div>

      <Toast pesan={toast?.pesan} tipe={toast?.tipe} onTutup={() => setToast(null)} />
    </div>
  );
}

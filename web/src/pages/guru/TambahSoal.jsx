import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import FormField, { inputClass } from '../../components/ui/FormField';
import KondisiHalaman from '../../components/ui/KondisiHalaman';
import Toast from '../../components/ui/Toast';
import { usePengaturan } from '../../context/PengaturanContext';
import { ambilDaftarKuis, ambilSoal, simpanSoal, ubahSoal } from '../../services/api';
import { LEVEL_BLOOM } from '../../theme/tokens';

const buatFormKosong = (kuisId = '', durasiDefault = 30) => ({
  kuis_id: kuisId ? String(kuisId) : '',
  tipe: 'pg',
  bloom: 'C2',
  kesulitan: 'sedang',
  durasi_detik: durasiDefault || 30,
  teks: '',
  opsi: { A: '', B: '', C: '', D: '' },
  kunci: '',
  jawabanIsian: '',
  pembahasan: '',
});

function validasi(f) {
  const e = {};
  if (!f.kuis_id) e.kuis_id = 'Pilih kuis terlebih dahulu';
  if (!f.teks.trim()) e.teks = 'Teks soal wajib diisi';
  const durasi = Number(f.durasi_detik);
  if (!durasi || durasi < 5 || durasi > 300) e.durasi_detik = 'Durasi antara 5 sampai 300 detik';

  if (f.tipe === 'pg') {
    const kosong = Object.entries(f.opsi)
      .filter(([, v]) => !v.trim())
      .map(([k]) => k);
    if (kosong.length) e.opsi = `Opsi ${kosong.join(', ')} belum diisi`;
    if (!f.kunci) e.kunci = 'Pilih satu kunci jawaban';
  }
  if (f.tipe === 'bs' && !['A', 'B'].includes(f.kunci)) {
    e.kunci = 'Pilih Benar atau Salah';
  }
  if (f.tipe === 'isian' && !f.jawabanIsian.trim()) {
    e.jawabanIsian = 'Jawaban benar wajib diisi';
  }
  return e;
}

export default function TambahSoal() {
  const { id } = useParams();
  const modeEdit = Boolean(id);
  const [params] = useSearchParams();
  const kuisDariUrl = params.get('kuis') || '';
  const navigate = useNavigate();
  const { pengaturan } = usePengaturan();

  const [daftarKuis, setDaftarKuis] = useState([]);
  const [form, setForm] = useState(() => buatFormKosong(kuisDariUrl, pengaturan.durasiDefault));
  const [error, setError] = useState({});
  const [memuat, setMemuat] = useState(true);
  const [errorMuat, setErrorMuat] = useState('');
  const [menyimpan, setMenyimpan] = useState(false);
  const [toast, setToast] = useState(null);

  const muat = useCallback(async () => {
    setMemuat(true);
    setErrorMuat('');
    try {
      const kuisList = await ambilDaftarKuis();
      setDaftarKuis(kuisList);

      if (modeEdit) {
        const soal = await ambilSoal(id);
        const petaOpsi = { A: '', B: '', C: '', D: '' };
        let kunci = '';
        let jawabanIsian = '';
        (soal.opsi || []).forEach((o) => {
          if (o.huruf in petaOpsi) petaOpsi[o.huruf] = o.teks || '';
          if (o.is_kunci) {
            kunci = o.huruf;
            jawabanIsian = o.teks || '';
          }
        });

        setForm({
          kuis_id: String(soal.kuis_id),
          tipe: soal.tipe || 'pg',
          bloom: soal.bloom || 'C2',
          kesulitan: soal.kesulitan || 'sedang',
          durasi_detik: soal.durasi_detik ?? 30,
          teks: soal.teks || '',
          opsi: petaOpsi,
          kunci,
          jawabanIsian,
          pembahasan: soal.pembahasan || '',
        });
      } else {
        const defaultKuis = kuisDariUrl || (kuisList[0]?.id ? String(kuisList[0].id) : '');
        setForm(buatFormKosong(defaultKuis, pengaturan.durasiDefault));
      }
    } catch (err) {
      setErrorMuat(err.message || 'Gagal memuat data soal');
    } finally {
      setMemuat(false);
    }
  }, [id, modeEdit, kuisDariUrl, pengaturan.durasiDefault]);

  useEffect(() => {
    muat();
  }, [muat]);

  const ubah = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: name === 'durasi_detik' ? Number(value) : value }));
  };

  const ubahTipe = (e) => setForm((f) => ({ ...f, tipe: e.target.value, kunci: '' }));
  const ubahOpsi = (huruf, value) =>
    setForm((f) => ({ ...f, opsi: { ...f.opsi, [huruf]: value } }));

  const submit = async (e) => {
    e.preventDefault();
    const hasil = validasi(form);
    setError(hasil);
    if (Object.keys(hasil).length > 0) {
      document.getElementById(Object.keys(hasil)[0])?.focus();
      return;
    }

    let opsiPayload = [];
    if (form.tipe === 'pg') {
      opsiPayload = ['A', 'B', 'C', 'D'].map((h) => ({
        huruf: h,
        teks: form.opsi[h].trim(),
        is_kunci: form.kunci === h,
      }));
    } else if (form.tipe === 'bs') {
      opsiPayload = [
        { huruf: 'A', teks: 'Benar', is_kunci: form.kunci === 'A' },
        { huruf: 'B', teks: 'Salah', is_kunci: form.kunci === 'B' },
      ];
    } else {
      opsiPayload = [{ huruf: 'A', teks: form.jawabanIsian.trim(), is_kunci: true }];
    }

    const payload = {
      kuis_id: Number(form.kuis_id),
      tipe: form.tipe,
      teks: form.teks.trim(),
      bloom: form.bloom,
      kesulitan: form.kesulitan,
      durasi_detik: Number(form.durasi_detik),
      pembahasan: form.pembahasan.trim() || null,
      opsi: opsiPayload,
    };

    setMenyimpan(true);
    try {
      if (modeEdit) {
        await ubahSoal(id, payload);
      } else {
        await simpanSoal(payload);
      }
      navigate('/guru/soal', {
        state: {
          pesan: modeEdit ? 'Soal berhasil diperbarui' : 'Soal berhasil disimpan',
          kuisId: Number(form.kuis_id),
        },
      });
    } catch (err) {
      setToast({ pesan: err.message || 'Gagal menyimpan soal', tipe: 'gagal' });
    } finally {
      setMenyimpan(false);
    }
  };

  if (memuat || errorMuat || (!modeEdit && daftarKuis.length === 0)) {
    return (
      <div className="max-w-4xl space-y-4">
        <Link to="/guru/soal" className="text-sm text-indigo-600 hover:underline">
          ← Kembali ke bank soal
        </Link>
        <KondisiHalaman
          memuat={memuat}
          error={errorMuat}
          kosong={!memuat && !errorMuat && daftarKuis.length === 0}
          pesanKosong="Belum ada kuis. Buat kuis dulu di Bank Soal sebelum menambah soal."
          teksAksiKosong="Buka Bank Soal"
          toAksiKosong="/guru/soal"
          onCobaLagi={muat}
        />
      </div>
    );
  }

  return (
    <div className="max-w-4xl">
      <Link to="/guru/soal" className="text-sm text-indigo-600 hover:underline">
        ← Kembali ke bank soal
      </Link>
      <h1 className="text-2xl font-bold mt-2 mb-4">{modeEdit ? 'Edit soal' : 'Tambah soal'}</h1>

      <form onSubmit={submit} noValidate className="space-y-4">
        <Card title="Identitas soal">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            <FormField id="kuis_id" label="Kuis tujuan *" error={error.kuis_id}>
              <select
                id="kuis_id"
                name="kuis_id"
                value={form.kuis_id}
                onChange={ubah}
                className={inputClass(error.kuis_id)}
              >
                <option value="">-- Pilih kuis --</option>
                {daftarKuis.map((k) => (
                  <option key={k.id} value={String(k.id)}>
                    {k.judul} ({k.mapel})
                  </option>
                ))}
              </select>
            </FormField>

            <FormField id="tipe" label="Tipe soal">
              <select id="tipe" name="tipe" value={form.tipe} onChange={ubahTipe} className={inputClass()}>
                <option value="pg">Pilihan ganda</option>
                <option value="bs">Benar / Salah</option>
                <option value="isian">Isian singkat</option>
              </select>
            </FormField>

            <FormField id="bloom" label="Level Bloom">
              <select id="bloom" name="bloom" value={form.bloom} onChange={ubah} className={inputClass()}>
                {LEVEL_BLOOM.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField id="kesulitan" label="Kesulitan">
              <select
                id="kesulitan"
                name="kesulitan"
                value={form.kesulitan}
                onChange={ubah}
                className={inputClass()}
              >
                <option value="mudah">Mudah</option>
                <option value="sedang">Sedang</option>
                <option value="sulit">Sulit</option>
              </select>
            </FormField>

            <FormField id="durasi_detik" label="Durasi (detik)" error={error.durasi_detik} hint="5 – 300 detik">
              <input
                id="durasi_detik"
                name="durasi_detik"
                type="number"
                min="5"
                max="300"
                value={form.durasi_detik}
                onChange={ubah}
                className={inputClass(error.durasi_detik)}
                aria-invalid={!!error.durasi_detik}
              />
            </FormField>
          </div>
        </Card>

        <Card title="Isi soal">
          <div className="space-y-4">
            <FormField id="teks" label="Teks soal *" error={error.teks}>
              <textarea
                id="teks"
                name="teks"
                rows="3"
                value={form.teks}
                onChange={ubah}
                placeholder="Berapa jumlah sisi pada segitiga?"
                className={inputClass(error.teks)}
                aria-invalid={!!error.teks}
                aria-describedby={error.teks ? 'teks-error' : undefined}
              />
            </FormField>

            {form.tipe === 'pg' && (
              <fieldset className="text-sm">
                <legend className="font-medium text-slate-700 mb-2">
                  Opsi jawaban — pilih satu sebagai kunci *
                </legend>
                {Object.keys(form.opsi).map((huruf) => (
                  <div key={huruf} className="flex items-center gap-3 mb-2">
                    <input
                      type="radio"
                      id={`kunci-${huruf}`}
                      name="kunci"
                      value={huruf}
                      checked={form.kunci === huruf}
                      onChange={ubah}
                      className="w-4 h-4 accent-indigo-600"
                      aria-label={`Jadikan ${huruf} kunci jawaban`}
                    />
                    <span
                      className={`w-8 h-8 shrink-0 rounded grid place-items-center font-semibold ${
                        form.kunci === huruf ? 'bg-indigo-600 text-white' : 'bg-slate-100'
                      }`}
                      aria-hidden="true"
                    >
                      {huruf}
                    </span>
                    <input
                      id={huruf === 'A' ? 'opsi' : undefined}
                      value={form.opsi[huruf]}
                      onChange={(e) => ubahOpsi(huruf, e.target.value)}
                      aria-label={`Opsi ${huruf}`}
                      className={inputClass(error.opsi && !form.opsi[huruf].trim())}
                    />
                  </div>
                ))}
                {error.opsi && (
                  <p role="alert" className="text-xs text-red-600">
                    {error.opsi}
                  </p>
                )}
                {error.kunci && (
                  <p id="kunci" tabIndex={-1} role="alert" className="text-xs text-red-600">
                    {error.kunci}
                  </p>
                )}
              </fieldset>
            )}

            {form.tipe === 'bs' && (
              <fieldset className="text-sm">
                <legend className="font-medium text-slate-700 mb-2">Jawaban benar *</legend>
                <div className="flex gap-3">
                  {[
                    { huruf: 'A', label: 'Benar' },
                    { huruf: 'B', label: 'Salah' },
                  ].map((v) => (
                    <label
                      key={v.huruf}
                      className={`flex items-center gap-2 border rounded-lg px-4 py-2 cursor-pointer ${
                        form.kunci === v.huruf ? 'border-indigo-600 bg-indigo-50' : 'border-slate-300'
                      }`}
                    >
                      <input
                        type="radio"
                        name="kunci"
                        value={v.huruf}
                        checked={form.kunci === v.huruf}
                        onChange={ubah}
                        className="accent-indigo-600"
                      />
                      {v.label}
                    </label>
                  ))}
                </div>
                {error.kunci && (
                  <p id="kunci" tabIndex={-1} role="alert" className="mt-1 text-xs text-red-600">
                    {error.kunci}
                  </p>
                )}
              </fieldset>
            )}

            {form.tipe === 'isian' && (
              <FormField id="jawabanIsian" label="Jawaban benar *" error={error.jawabanIsian}>
                <input
                  id="jawabanIsian"
                  name="jawabanIsian"
                  value={form.jawabanIsian}
                  onChange={ubah}
                  className={inputClass(error.jawabanIsian)}
                  aria-invalid={!!error.jawabanIsian}
                />
              </FormField>
            )}

            <FormField id="pembahasan" label="Pembahasan (tampil setelah jawaban dikunci)">
              <textarea
                id="pembahasan"
                name="pembahasan"
                rows="2"
                value={form.pembahasan}
                onChange={ubah}
                className={inputClass()}
              />
            </FormField>
          </div>
        </Card>

        <div className="flex flex-col-reverse sm:flex-row justify-end gap-2">
          {!modeEdit && (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setForm(buatFormKosong(kuisDariUrl || daftarKuis[0]?.id, pengaturan.durasiDefault));
                setError({});
              }}
            >
              Reset
            </Button>
          )}
          <Button type="submit" disabled={menyimpan}>
            {menyimpan ? 'Menyimpan…' : modeEdit ? 'Simpan perubahan' : 'Simpan soal'}
          </Button>
        </div>
      </form>

      <Toast pesan={toast?.pesan} tipe={toast?.tipe} onTutup={() => setToast(null)} />
    </div>
  );
}

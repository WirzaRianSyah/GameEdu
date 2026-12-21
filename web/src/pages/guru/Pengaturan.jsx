import { useCallback, useEffect, useState } from 'react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Toast from '../../components/ui/Toast';
import Saklar from '../../components/ui/Saklar';
import KondisiHalaman from '../../components/ui/KondisiHalaman';
import FormField, { inputClass } from '../../components/ui/FormField';
import { useAuth } from '../../context/AuthContext';
import { usePengaturan, pengaturanDefault } from '../../context/PengaturanContext';
import {
  ambilProfil,
  gantiPassword,
  pairingSmartboard,
  simpanProfil,
} from '../../services/api';
import { DAFTAR_MAPEL } from '../../theme/tokens';

const MODE_PREF = ['Speed Clash', 'Territory Grid'];

export default function Pengaturan() {
  const { perbaruiGuru } = useAuth();
  const { pengaturan, simpan: simpanPref, reset: resetPref } = usePengaturan();

  const [memuat, setMemuat] = useState(true);
  const [errorMuat, setErrorMuat] = useState('');

  // Form profil guru (API)
  const [profil, setProfil] = useState({ nama: '', mapel: 'Matematika', sekolah: '', email: '' });
  const [errProfil, setErrProfil] = useState({});
  const [simpanProfilLoading, setSimpanProfilLoading] = useState(false);

  // Form ganti password (API)
  const [pwd, setPwd] = useState({ password_lama: '', password_baru: '' });
  const [errPwd, setErrPwd] = useState({});
  const [simpanPwdLoading, setSimpanPwdLoading] = useState(false);

  // Form pairing smartboard (API)
  const [pairing, setPairing] = useState({ kode_pairing: '', nama: 'Smartboard Kelas' });
  const [errPairing, setErrPairing] = useState({});
  const [pairingLoading, setPairingLoading] = useState(false);

  // Form preferensi lokal (localStorage)
  const [pref, setPref] = useState(pengaturan);
  const [errPref, setErrPref] = useState({});
  const [konfirmasiReset, setKonfirmasiReset] = useState(false);

  const [toast, setToast] = useState(null);
  const tampilToast = (pesan, tipe = 'sukses') => setToast({ pesan, tipe });

  const muat = useCallback(async () => {
    setMemuat(true);
    setErrorMuat('');
    try {
      const p = await ambilProfil();
      setProfil({
        nama: p.nama || '',
        mapel: p.mapel || 'Matematika',
        sekolah: p.sekolah || '',
        email: p.email || '',
      });
      perbaruiGuru(p);
    } catch (err) {
      setErrorMuat(err.message || 'Gagal memuat profil guru');
    } finally {
      setMemuat(false);
    }
  }, [perbaruiGuru]);

  useEffect(() => {
    muat();
  }, [muat]);

  const submitProfil = async (e) => {
    e.preventDefault();
    const err = {};
    if (profil.nama.trim().length < 3 || profil.nama.trim().length > 100) {
      err.nama = 'Nama harus 3–100 karakter';
    }
    if (!profil.sekolah.trim()) err.sekolah = 'Sekolah wajib diisi';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profil.email.trim())) {
      err.email = 'Format email tidak valid';
    }
    setErrProfil(err);
    if (Object.keys(err).length > 0) return;

    setSimpanProfilLoading(true);
    try {
      const terbaru = await simpanProfil({
        nama: profil.nama.trim(),
        mapel: profil.mapel,
        sekolah: profil.sekolah.trim(),
        email: profil.email.trim(),
      });
      perbaruiGuru(terbaru);
      tampilToast('Profil guru berhasil diperbarui');
    } catch (errApi) {
      tampilToast(errApi.message || 'Gagal memperbarui profil', 'gagal');
    } finally {
      setSimpanProfilLoading(false);
    }
  };

  const submitPassword = async (e) => {
    e.preventDefault();
    const err = {};
    if (!pwd.password_lama) err.password_lama = 'Password lama wajib diisi';
    if (pwd.password_baru.length < 8) err.password_baru = 'Password baru minimal 8 karakter';
    setErrPwd(err);
    if (Object.keys(err).length > 0) return;

    setSimpanPwdLoading(true);
    try {
      await gantiPassword(pwd);
      setPwd({ password_lama: '', password_baru: '' });
      tampilToast('Password berhasil diperbarui');
    } catch (errApi) {
      tampilToast(errApi.message || 'Gagal mengganti password', 'gagal');
    } finally {
      setSimpanPwdLoading(false);
    }
  };

  const submitPairing = async (e) => {
    e.preventDefault();
    const kode = pairing.kode_pairing.trim().toUpperCase();
    const err = {};
    if (!/^[A-Z0-9]{3}-[A-Z0-9]{3}$/.test(kode)) {
      err.kode_pairing = 'Format kode harus seperti K7Q-29D';
    }
    if (!pairing.nama.trim()) err.nama = 'Nama smartboard wajib diisi';
    setErrPairing(err);
    if (Object.keys(err).length > 0) return;

    setPairingLoading(true);
    try {
      const res = await pairingSmartboard({ kode_pairing: kode, nama: pairing.nama.trim() });
      tampilToast(`Smartboard "${res.nama}" berhasil terhubung (${res.kode_pairing})`);
      setPairing((p) => ({ ...p, kode_pairing: '' }));
    } catch (errApi) {
      tampilToast(errApi.message || 'Gagal menghubungkan smartboard', 'gagal');
    } finally {
      setPairingLoading(false);
    }
  };

  const submitPreferensi = (e) => {
    e.preventDefault();
    const err = {};
    const durasi = Number(pref.durasiDefault);
    if (!durasi || durasi < 5 || durasi > 300) err.durasiDefault = 'Durasi antara 5 sampai 300 detik';
    const kkm = Number(pref.kkm);
    if (pref.kkm === '' || kkm < 0 || kkm > 100) err.kkm = 'KKM antara 0 sampai 100';
    setErrPref(err);
    if (Object.keys(err).length > 0) return;

    const bersih = { ...pref, durasiDefault: durasi, kkm };
    simpanPref(bersih);
    setPref(bersih);
    tampilToast('Preferensi sesi tersimpan');
  };

  const kembalikanPref = () => {
    resetPref();
    setPref(pengaturanDefault);
    setErrPref({});
    setKonfirmasiReset(false);
    tampilToast('Preferensi dikembalikan ke bawaan');
  };

  if (memuat || errorMuat) {
    return (
      <div className="space-y-4 max-w-4xl">
        <h1 className="text-2xl font-bold">Pengaturan</h1>
        <KondisiHalaman memuat={memuat} error={errorMuat} onCobaLagi={muat} />
      </div>
    );
  }

  const inisial =
    profil.nama
      .trim()
      .split(/\s+/)
      .map((k) => k[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'GR';

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold">Pengaturan</h1>
        <p className="text-sm text-slate-500">
          Kelola profil akun guru, pairing smartboard, dan preferensi sesi DOLAN.
        </p>
      </div>

      {/* 1. Profil guru */}
      <form onSubmit={submitProfil} noValidate>
        <Card
          title="👤 Profil guru"
          action={
            <Button type="submit" disabled={simpanProfilLoading}>
              {simpanProfilLoading ? 'Menyimpan…' : 'Simpan profil'}
            </Button>
          }
        >
          <div className="flex items-center gap-4 mb-4">
            <div
              className="w-16 h-16 rounded-full bg-emerald-400 text-slate-900 grid place-items-center text-xl font-bold"
              aria-hidden="true"
            >
              {inisial}
            </div>
            <div className="text-sm">
              <div className="font-semibold">{profil.nama || 'Nama guru'}</div>
              <div className="text-slate-500">
                {profil.mapel} · {profil.sekolah || 'Nama sekolah'}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField id="nama" label="Nama lengkap *" error={errProfil.nama}>
              <input
                id="nama"
                value={profil.nama}
                onChange={(e) => setProfil({ ...profil, nama: e.target.value })}
                className={inputClass(errProfil.nama)}
              />
            </FormField>
            <FormField id="mapel" label="Mata pelajaran utama">
              <select
                id="mapel"
                value={profil.mapel}
                onChange={(e) => setProfil({ ...profil, mapel: e.target.value })}
                className={inputClass()}
              >
                {[...new Set([...DAFTAR_MAPEL, profil.mapel].filter(Boolean))].map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField id="sekolah" label="Sekolah *" error={errProfil.sekolah}>
              <input
                id="sekolah"
                value={profil.sekolah}
                onChange={(e) => setProfil({ ...profil, sekolah: e.target.value })}
                className={inputClass(errProfil.sekolah)}
              />
            </FormField>
            <FormField id="email" label="Email *" error={errProfil.email}>
              <input
                id="email"
                type="email"
                value={profil.email}
                onChange={(e) => setProfil({ ...profil, email: e.target.value })}
                className={inputClass(errProfil.email)}
              />
            </FormField>
          </div>
        </Card>
      </form>

      {/* 2. Hubungkan Smartboard */}
      <form onSubmit={submitPairing} noValidate>
        <Card
          title="📺 Hubungkan smartboard"
          action={
            <Button type="submit" disabled={pairingLoading}>
              {pairingLoading ? 'Menghubungkan…' : 'Hubungkan'}
            </Button>
          }
        >
          <p className="text-xs text-slate-500 mb-3">
            Masukkan kode pairing yang tampil di layar smartboard kelas agar papan terhubung ke akun Anda.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField
              id="kode_pairing"
              label="Kode pairing *"
              error={errPairing.kode_pairing}
              hint="Contoh: K7Q-29D"
            >
              <input
                id="kode_pairing"
                placeholder="K7Q-29D"
                value={pairing.kode_pairing}
                onChange={(e) =>
                  setPairing({ ...pairing, kode_pairing: e.target.value.toUpperCase() })
                }
                className={`${inputClass(errPairing.kode_pairing)} font-mono uppercase`}
              />
            </FormField>
            <FormField id="nama_smartboard" label="Nama smartboard *" error={errPairing.nama}>
              <input
                id="nama_smartboard"
                placeholder="Smartboard Ruang XI IPA 2"
                value={pairing.nama}
                onChange={(e) => setPairing({ ...pairing, nama: e.target.value })}
                className={inputClass(errPairing.nama)}
              />
            </FormField>
          </div>
        </Card>
      </form>

      {/* 3. Ganti Password */}
      <form onSubmit={submitPassword} noValidate>
        <Card
          title="🔐 Ganti password"
          action={
            <Button type="submit" variant="outline" disabled={simpanPwdLoading}>
              {simpanPwdLoading ? 'Mengubah…' : 'Ubah password'}
            </Button>
          }
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField id="password_lama" label="Password lama *" error={errPwd.password_lama}>
              <input
                id="password_lama"
                type="password"
                value={pwd.password_lama}
                onChange={(e) => setPwd({ ...pwd, password_lama: e.target.value })}
                className={inputClass(errPwd.password_lama)}
              />
            </FormField>
            <FormField
              id="password_baru"
              label="Password baru *"
              error={errPwd.password_baru}
              hint="Minimal 8 karakter"
            >
              <input
                id="password_baru"
                type="password"
                value={pwd.password_baru}
                onChange={(e) => setPwd({ ...pwd, password_baru: e.target.value })}
                className={inputClass(errPwd.password_baru)}
              />
            </FormField>
          </div>
        </Card>
      </form>

      {/* 4. Preferensi lokal */}
      <form onSubmit={submitPreferensi} noValidate className="space-y-6">
        <Card
          title="🎮 Preferensi sesi game"
          action={
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={() => setKonfirmasiReset(true)}>
                Reset bawaan
              </Button>
              <Button type="submit">Simpan preferensi</Button>
            </div>
          }
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-2">
            <FormField id="modeDefault" label="Mode bawaan">
              <select
                id="modeDefault"
                value={pref.modeDefault}
                onChange={(e) => setPref({ ...pref, modeDefault: e.target.value })}
                className={inputClass()}
              >
                {MODE_PREF.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField id="durasiDefault" label="Durasi per soal (detik)" error={errPref.durasiDefault}>
              <input
                id="durasiDefault"
                type="number"
                min={5}
                max={300}
                value={pref.durasiDefault}
                onChange={(e) => setPref({ ...pref, durasiDefault: e.target.value })}
                className={inputClass(errPref.durasiDefault)}
              />
            </FormField>
            <FormField
              id="kkm"
              label="KKM (batas tuntas)"
              error={errPref.kkm}
              hint="Dipakai di halaman Laporan"
            >
              <input
                id="kkm"
                type="number"
                min={0}
                max={100}
                value={pref.kkm}
                onChange={(e) => setPref({ ...pref, kkm: e.target.value })}
                className={inputClass(errPref.kkm)}
              />
            </FormField>
          </div>
          <Saklar
            id="tampilkanPeringkat"
            label="Tampilkan papan peringkat"
            ket="Peringkat siswa muncul di smartboard setelah tiap soal."
            checked={pref.tampilkanPeringkat}
            onChange={(v) => setPref({ ...pref, tampilkanPeringkat: v })}
          />
          <Saklar
            id="efekSuara"
            label="Efek suara"
            ket="Bunyi hitung mundur dan buzzer saat sesi berlangsung."
            checked={pref.efekSuara}
            onChange={(v) => setPref({ ...pref, efekSuara: v })}
          />
        </Card>

        <Card title="🔔 Notifikasi di Beranda">
          <Saklar
            id="notifSesi"
            label="Sesi game"
            ket="Sesi yang sedang berlangsung dan jadwal terdekat."
            checked={pref.notifSesi}
            onChange={(v) => setPref({ ...pref, notifSesi: v })}
          />
          <Saklar
            id="notifSiswa"
            label="Siswa belum login"
            ket="Pengingat siswa yang belum pernah masuk aplikasi."
            checked={pref.notifSiswa}
            onChange={(v) => setPref({ ...pref, notifSiswa: v })}
          />
          <Saklar
            id="notifSoal"
            label="Bank soal"
            ket="Saran menambah soal HOTS (C4–C6)."
            checked={pref.notifSoal}
            onChange={(v) => setPref({ ...pref, notifSoal: v })}
          />
        </Card>
      </form>

      <Modal
        terbuka={konfirmasiReset}
        judul="Kembalikan preferensi ke bawaan?"
        onTutup={() => setKonfirmasiReset(false)}
      >
        <p className="text-sm text-slate-600">
          Preferensi KKM, durasi soal, mode bawaan, dan notifikasi akan dikembalikan ke nilai awal.
        </p>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={() => setKonfirmasiReset(false)}>
            Batal
          </Button>
          <Button type="button" onClick={kembalikanPref}>
            Ya, kembalikan
          </Button>
        </div>
      </Modal>

      <Toast pesan={toast?.pesan} tipe={toast?.tipe} onTutup={() => setToast(null)} />
    </div>
  );
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Modal from '../../components/ui/Modal';
import Button from '../../components/ui/Button';
import Toast from '../../components/ui/Toast';
import KondisiHalaman from '../../components/ui/KondisiHalaman';
import {
  ambilDaftarKelas,
  ambilSiswaKelas,
  hapusKelas,
  hapusSiswa,
  simpanKelas,
  simpanSiswa,
  ubahKelas,
  ubahSiswa,
} from '../../services/api';
import { infoTim, KODE_TIM, TIM } from '../../theme/tokens';

const css = `
.ks { --p:#4f35f5; --p2:#6d57ff; --p-soft:#eef0ff; --ink:#1c2236; --muted:#6b7491; --line:#e8ebf4; --orange:#ff7a2f; --bg:#f6f7fc; color:var(--ink); font-family:inherit; }
.ks, .ks * { box-sizing:border-box; }
.ks h1, .ks h2, .ks h3, .ks h4, .ks p { margin:0; }
.ks small { color:var(--muted); font-size:12px; }
.ks button { font-family:inherit; }

.ks-top-head { display:flex; justify-content:space-between; align-items:flex-end; gap:12px; flex-wrap:wrap; margin-bottom:20px; }
.ks-title { font-size:28px; font-weight:800; letter-spacing:-.3px; }
.ks-title span { color:var(--orange); }
.ks-sub { color:var(--muted); margin-top:6px; font-size:14px; }

.ks-stats { display:grid; grid-template-columns:repeat(4,1fr); gap:14px; margin-bottom:20px; }
.ks-stat { background:#fff; border-radius:18px; padding:16px 18px; box-shadow:0 2px 12px rgba(40,50,90,.06); display:flex; align-items:center; gap:14px; }
.ks-stat-ic { width:48px; height:48px; border-radius:15px; display:grid; place-items:center; font-size:22px; }
.ks-stat:nth-child(1) .ks-stat-ic { background:#eef0ff; }
.ks-stat:nth-child(2) .ks-stat-ic { background:#ffeede; }
.ks-stat:nth-child(3) .ks-stat-ic { background:#dcf7ea; }
.ks-stat:nth-child(4) .ks-stat-ic { background:#fff3d4; }
.ks-stat b { font-size:24px; display:block; line-height:1.1; }

.ks-grid { display:grid; grid-template-columns:300px minmax(0,1fr); gap:20px; align-items:start; }
.ks-side, .ks-main { background:#fff; border-radius:22px; padding:18px; box-shadow:0 2px 12px rgba(40,50,90,.06); }
.ks-head { display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; }
.ks-head h3 { font-size:17px; }

/* ===== Tombol ===== */
.ks-btn { display:inline-flex; align-items:center; justify-content:center; gap:6px; border:1px solid var(--line); background:#fff; color:var(--ink); padding:9px 15px; border-radius:12px; font-weight:700; font-size:13px; cursor:pointer; transition:all .15s ease; white-space:nowrap; }
.ks-btn:hover { background:var(--p-soft); border-color:var(--p); color:var(--p); transform:translateY(-1px); }
.ks-btn:active { transform:translateY(0); }
.ks-btn:disabled { opacity:.4; cursor:not-allowed; transform:none; }
.ks-btn.primary { background:linear-gradient(135deg,var(--p),var(--p2)); color:#fff; border-color:transparent; box-shadow:0 6px 14px rgba(79,53,245,.28); }
.ks-btn.primary:hover { filter:brightness(1.08); color:#fff; box-shadow:0 8px 18px rgba(79,53,245,.34); }
.ks-btn.orange { background:#fff3ea; color:#d9540a; border-color:#ffd9bf; }
.ks-btn.orange:hover { background:#ffe6d3; border-color:var(--orange); color:#d9540a; }
.ks-btn.sm { padding:6px 11px; font-size:12px; border-radius:10px; }
.ks-btn.edit { background:var(--p-soft); color:var(--p); border-color:transparent; }
.ks-btn.edit:hover { background:var(--p); color:#fff; }
.ks-btn.del { background:#fff0f2; color:#e0384f; border-color:transparent; }
.ks-btn.del:hover { background:#e0384f; color:#fff; }

/* ===== Daftar kelas ===== */
.ks-kelas { border:2px solid transparent; background:var(--bg); border-radius:16px; padding:14px; margin-bottom:10px; cursor:pointer; transition:all .15s; }
.ks-kelas:hover { transform:translateY(-2px); box-shadow:0 6px 14px rgba(40,50,90,.08); }
.ks-kelas.on { background:var(--p-soft); border-color:var(--p); }
.ks-kelas-top { display:flex; justify-content:space-between; align-items:center; gap:8px; font-weight:800; }
.ks-kelas-top em { font-style:normal; font-size:12px; color:var(--p); background:#fff; padding:3px 10px; border-radius:99px; white-space:nowrap; }
.ks-kelas small { display:block; margin-top:5px; }
.ks-kode-row { display:flex; align-items:center; justify-content:space-between; gap:8px; margin-top:6px; }
.ks-kode { font-family:ui-monospace,Consolas,monospace; font-weight:800; color:var(--ink); }
.ks-copy { border:1px solid var(--line); background:#fff; border-radius:8px; padding:2px 8px; font-size:11px; font-weight:700; cursor:pointer; color:var(--p); }
.ks-copy:hover { background:var(--p); color:#fff; border-color:var(--p); }
.ks-bar { height:6px; background:#e1e4f3; border-radius:9px; margin-top:10px; overflow:hidden; }
.ks-bar i { display:block; height:100%; background:linear-gradient(90deg,var(--p),var(--orange)); border-radius:9px; }

/* ===== Banner ===== */
.ks-banner { border-radius:20px; padding:22px; color:#fff; display:flex; justify-content:space-between; align-items:center; gap:16px; flex-wrap:wrap; margin-bottom:16px; }
.ks-banner h2 { font-size:26px; margin-bottom:4px; }
.ks-banner p { opacity:.95; margin-top:3px; font-size:14px; }
.ks-mini { display:flex; gap:10px; flex-wrap:wrap; }
.ks-mini div { background:rgba(255,255,255,.2); border-radius:14px; padding:10px 14px; text-align:center; min-width:96px; }
.ks-mini b { display:block; font-size:20px; }
.ks-mini small { color:#fff; opacity:.92; }

.ks-two { display:grid; grid-template-columns:1fr 1fr; gap:14px; margin-bottom:18px; }
.ks-box { background:var(--bg); border-radius:18px; padding:14px 16px; }
.ks-box h4 { font-size:15px; margin-bottom:10px; }
.ks-top { display:flex; align-items:center; gap:10px; padding:6px 0; }
.ks-top div b { display:block; font-size:14px; }
.ks-medal { font-size:20px; }
.ks-tl { margin-bottom:10px; }
.ks-tl-top { display:flex; justify-content:space-between; font-size:13px; font-weight:700; margin-bottom:4px; }
.ks-tl-bar { height:8px; background:#e1e4f3; border-radius:9px; overflow:hidden; }
.ks-tl-bar i { display:block; height:100%; border-radius:9px; }

/* ===== Toolbar ===== */
.ks-actions { display:flex; flex-wrap:wrap; gap:8px; margin-bottom:14px; }
.ks-filter { display:flex; flex-wrap:wrap; gap:8px; margin-bottom:10px; }
.ks-search { flex:1; min-width:200px; padding:10px 14px; border-radius:12px; border:1px solid var(--line); background:var(--bg); font-size:14px; outline:none; transition:.15s; }
.ks-search:focus { border-color:var(--p); background:#fff; box-shadow:0 0 0 3px rgba(79,53,245,.12); }
.ks-select { padding:10px 12px; border-radius:12px; border:1px solid var(--line); background:#fff; font-size:13px; font-weight:700; cursor:pointer; outline:none; }
.ks-select:focus { border-color:var(--p); }
.ks-chips { display:flex; flex-wrap:wrap; gap:8px; margin-bottom:14px; }
.ks-chip { border:1px solid var(--line); background:#fff; padding:7px 13px; border-radius:99px; font-size:12px; font-weight:700; cursor:pointer; color:var(--muted); transition:.15s; }
.ks-chip:hover { border-color:var(--p); color:var(--p); }
.ks-chip.on { background:var(--p); border-color:var(--p); color:#fff; }

/* ===== Tabel ===== */
.ks-scroll { overflow-x:auto; border:1px solid var(--line); border-radius:16px; }
.ks-table { width:100%; border-collapse:separate; border-spacing:0; min-width:820px; }
.ks-table thead th { position:sticky; top:0; background:#f1f3fb; text-align:left; font-size:11.5px; color:var(--muted); padding:12px 12px; text-transform:uppercase; letter-spacing:.06em; font-weight:800; border-bottom:1px solid var(--line); }
.ks-table tbody td { padding:12px; border-bottom:1px solid #f0f2f8; font-size:14px; vertical-align:middle; background:#fff; transition:background .12s; }
.ks-table tbody tr:nth-child(even) td { background:#fbfbfe; }
.ks-table tbody tr:hover td { background:#f2f1ff; }
.ks-table tbody tr:last-child td { border-bottom:none; }
.ks-no { color:var(--muted); font-weight:700; }
.ks-nama { display:flex; align-items:center; gap:11px; }
.ks-nama b { display:block; font-size:14px; }
.ks-av { width:38px; height:38px; border-radius:13px; color:#fff; display:grid; place-items:center; font-size:12px; font-weight:800; flex-shrink:0; }
.ks-nis { font-family:ui-monospace,Consolas,monospace; font-size:13px; color:var(--muted); }
.ks-tim { display:inline-block; padding:4px 12px; border-radius:99px; font-size:12px; font-weight:800; }
.ks-lv { min-width:120px; }
.ks-lv-b { display:inline-block; background:var(--p-soft); color:var(--p); font-weight:800; font-size:11px; padding:2px 9px; border-radius:8px; }
.ks-xpbar { height:5px; background:#e1e4f3; border-radius:9px; margin:6px 0 3px; overflow:hidden; }
.ks-xpbar i { display:block; height:100%; background:linear-gradient(90deg,var(--p),var(--orange)); }
.ks-nilai { display:inline-block; min-width:38px; text-align:center; font-weight:800; padding:4px 10px; border-radius:10px; font-size:13px; }
.n-tinggi { background:#d8f7e8; color:#0b7a55; }
.n-sedang { background:#fff1cf; color:#a36a00; }
.n-rendah { background:#ffdede; color:#c0283f; }
.ks-akun { display:inline-flex; align-items:center; gap:6px; font-size:12px; font-weight:800; padding:4px 11px; border-radius:99px; white-space:nowrap; }
.ks-akun::before { content:""; width:7px; height:7px; border-radius:50%; background:currentColor; }
.ks-akun.ok { background:#dcf7ea; color:#0f8a5b; }
.ks-akun.no { background:#fff3d4; color:#b87400; }
.ks-row-act { display:flex; gap:6px; justify-content:flex-end; }
.ks-empty { text-align:center; padding:36px; color:var(--muted); }

/* ===== Pagination ===== */
.ks-page { display:flex; justify-content:space-between; align-items:center; margin-top:16px; color:var(--muted); font-size:13px; flex-wrap:wrap; gap:10px; }
.ks-pager { display:flex; gap:6px; align-items:center; }
.ks-pg { min-width:34px; height:34px; border-radius:10px; border:1px solid var(--line); background:#fff; font-weight:700; font-size:13px; cursor:pointer; color:var(--ink); transition:.15s; padding:0 10px; }
.ks-pg:hover:not(:disabled) { border-color:var(--p); color:var(--p); background:var(--p-soft); }
.ks-pg.on { background:var(--p); border-color:var(--p); color:#fff; }
.ks-pg:disabled { opacity:.4; cursor:not-allowed; }

@media (max-width:1100px) { .ks-grid { grid-template-columns:1fr; } .ks-stats { grid-template-columns:repeat(2,1fr); } .ks-two { grid-template-columns:1fr; } }
@media (max-width:520px) { .ks-title { font-size:23px; } .ks-mini div { min-width:80px; } }
`;

const PER_PAGE = 10;
const WARNA = ['#4f35f5', '#ff7a2f', '#16a06b', '#e0489a', '#2f8cff', '#8b5cf6'];
const GRADIENT_BANNER = [
  ['#4f35f5', '#7c66ff'],
  ['#0f766e', '#14b8a6'],
  ['#d97706', '#f97316'],
  ['#be185d', '#ec4899'],
];
const MEDALI = ['🥇', '🥈', '🥉'];

const inisial = (n = '') =>
  n
    .split(/\s+/)
    .filter(Boolean)
    .map((x) => x[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'SW';
const warnaAv = (n = '') => WARNA[[...n].reduce((a, c) => a + c.charCodeAt(0), 0) % WARNA.length];
const level = (xp) => Math.floor(Number(xp || 0) / 500) + 1;
const kelasNilai = (n) => (n >= 85 ? 'tinggi' : n >= 70 ? 'sedang' : 'rendah');
const acakArr = (arr) => [...arr].sort(() => Math.random() - 0.5);
const statusAkun = (s) => (s.login_terakhir ? 'Aktif' : 'Belum login');

export default function KelasSiswa() {
  const inputCsvRef = useRef(null);

  const [daftarKelas, setDaftarKelas] = useState([]);
  const [kelasId, setKelasId] = useState(null);
  const [siswaKelas, setSiswaKelas] = useState([]);

  const [memuatKelas, setMemuatKelas] = useState(true);
  const [memuatSiswa, setMemuatSiswa] = useState(false);
  const [errorKelas, setErrorKelas] = useState('');
  const [errorSiswa, setErrorSiswa] = useState('');

  const [q, setQ] = useState('');
  const [timF, setTimF] = useState('Semua');
  const [statusF, setStatusF] = useState('Semua');
  const [urut, setUrut] = useState('nama');
  const [page, setPage] = useState(1);

  const [modalKelas, setModalKelas] = useState(null); // { id?, nama, tahun_ajaran }
  const [modalSiswa, setModalSiswa] = useState(null); // { id?, nama, nis, tim_default }
  const [konfirmasiHapus, setKonfirmasiHapus] = useState(null); // { jenis: 'kelas'|'siswa', id, label }
  const [hasilImpor, setHasilImpor] = useState(null); // { berhasil, gagal: [{ baris, pesan }] }
  const [sedangSimpan, setSedangSimpan] = useState(false);
  const [toast, setToast] = useState(null);

  const info = (pesan, tipe = 'sukses') => setToast({ pesan, tipe });

  const muatKelas = useCallback(async () => {
    setMemuatKelas(true);
    setErrorKelas('');
    try {
      const list = await ambilDaftarKelas();
      setDaftarKelas(list);
      setKelasId((prev) => {
        if (prev && list.some((k) => Number(k.id) === Number(prev))) return prev;
        return list[0]?.id ?? null;
      });
    } catch (err) {
      setErrorKelas(err.message || 'Gagal memuat daftar kelas');
    } finally {
      setMemuatKelas(false);
    }
  }, []);

  const muatSiswa = useCallback(async (id) => {
    if (!id) {
      setSiswaKelas([]);
      return;
    }
    setMemuatSiswa(true);
    setErrorSiswa('');
    try {
      const list = await ambilSiswaKelas(id);
      setSiswaKelas(list);
    } catch (err) {
      setErrorSiswa(err.message || 'Gagal memuat daftar siswa');
    } finally {
      setMemuatSiswa(false);
    }
  }, []);

  useEffect(() => {
    muatKelas();
  }, [muatKelas]);

  useEffect(() => {
    muatSiswa(kelasId);
  }, [kelasId, muatSiswa]);

  const kelas = daftarKelas.find((k) => Number(k.id) === Number(kelasId)) || null;
  const idxKelas = Math.max(
    0,
    daftarKelas.findIndex((k) => Number(k.id) === Number(kelasId))
  );
  const warnaBanner = GRADIENT_BANNER[idxKelas % GRADIENT_BANNER.length];

  const hasil = useMemo(() => {
    const cari = q.toLowerCase();
    const f = siswaKelas.filter(
      (s) =>
        (timF === 'Semua' || s.tim_default === timF) &&
        (statusF === 'Semua' || statusAkun(s) === statusF) &&
        (s.nama.toLowerCase().includes(cari) || String(s.nis).includes(cari))
    );
    if (urut === 'xp') return [...f].sort((a, b) => Number(b.xp || 0) - Number(a.xp || 0));
    if (urut === 'nilai') return [...f].sort((a, b) => (b.nilai ?? -1) - (a.nilai ?? -1));
    return [...f].sort((a, b) => a.nama.localeCompare(b.nama));
  }, [siswaKelas, q, timF, statusF, urut]);

  const totalPage = Math.max(1, Math.ceil(hasil.length / PER_PAGE));
  const hal = Math.min(page, totalPage);
  const tampil = hasil.slice((hal - 1) * PER_PAGE, hal * PER_PAGE);

  const nomorHalaman = [];
  for (let n = 1; n <= totalPage; n++) {
    if (n === 1 || n === totalPage || Math.abs(n - hal) <= 1) nomorHalaman.push(n);
    else if (nomorHalaman[nomorHalaman.length - 1] !== '…') nomorHalaman.push('…');
  }

  const bernilai = siswaKelas.filter((s) => s.nilai !== null && s.nilai !== undefined);
  const rataNilai = bernilai.length
    ? Math.round(bernilai.reduce((a, s) => a + Number(s.nilai), 0) / bernilai.length)
    : 0;
  const totalXp = siswaKelas.reduce((a, s) => a + Number(s.xp || 0), 0);
  const aktifKelas = siswaKelas.filter((s) => Boolean(s.login_terakhir)).length;
  const top3 = [...siswaKelas].sort((a, b) => Number(b.xp || 0) - Number(a.xp || 0)).slice(0, 3);

  const papanTim = KODE_TIM.map((kode) => ({
    kode,
    ...TIM[kode],
    xp: siswaKelas
      .filter((s) => s.tim_default === kode)
      .reduce((a, s) => a + Number(s.xp || 0), 0),
    anggota: siswaKelas.filter((s) => s.tim_default === kode).length,
  }));
  const maxTim = Math.max(...papanTim.map((t) => t.xp), 1);

  const totalSiswaSemua = daftarKelas.reduce((a, k) => a + Number(k.jumlah_siswa || 0), 0);
  const maxKelas = Math.max(...daftarKelas.map((k) => Number(k.jumlah_siswa || 0)), 1);

  const pilihKelas = (id) => {
    setKelasId(id);
    setPage(1);
    setQ('');
    setTimF('Semua');
    setStatusF('Semua');
  };

  const salinKode = async (e, kode) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(kode);
      info(`Kode "${kode}" disalin ke clipboard`);
    } catch {
      info(`Kode kelas: ${kode}`);
    }
  };

  // === CRUD Kelas ===
  const simpanFormKelas = async (e) => {
    e.preventDefault();
    if (!modalKelas.nama.trim() || !modalKelas.tahun_ajaran.trim()) {
      info('Nama kelas dan tahun ajaran wajib diisi', 'gagal');
      return;
    }
    setSedangSimpan(true);
    try {
      const payload = {
        nama: modalKelas.nama.trim(),
        tahun_ajaran: modalKelas.tahun_ajaran.trim(),
      };
      if (modalKelas.id) {
        await ubahKelas(modalKelas.id, payload);
        info('Data kelas diperbarui');
      } else {
        const baru = await simpanKelas(payload);
        setKelasId(baru.id);
        info(`Kelas "${baru.nama}" dibuat (${baru.kode_gabung})`);
      }
      setModalKelas(null);
      await muatKelas();
    } catch (err) {
      info(err.message || 'Gagal menyimpan kelas', 'gagal');
    } finally {
      setSedangSimpan(false);
    }
  };

  // === CRUD Siswa ===
  const simpanFormSiswa = async (e) => {
    e.preventDefault();
    if (!modalSiswa.nama.trim() || !modalSiswa.nis.trim()) {
      info('Nama dan NIS wajib diisi', 'gagal');
      return;
    }
    setSedangSimpan(true);
    try {
      const payload = {
        nama: modalSiswa.nama.trim(),
        nis: modalSiswa.nis.trim(),
        ...(modalSiswa.tim_default ? { tim_default: modalSiswa.tim_default } : {}),
      };
      if (modalSiswa.id) {
        await ubahSiswa(modalSiswa.id, payload);
        info('Data siswa diperbarui');
      } else {
        await simpanSiswa(kelasId, payload);
        info('Siswa baru ditambahkan');
      }
      setModalSiswa(null);
      await Promise.all([muatSiswa(kelasId), muatKelas()]);
    } catch (err) {
      info(err.message || 'Gagal menyimpan siswa', 'gagal');
    } finally {
      setSedangSimpan(false);
    }
  };

  // === Hapus Kelas / Siswa ===
  const eksekusiHapus = async () => {
    if (!konfirmasiHapus) return;
    setSedangSimpan(true);
    try {
      if (konfirmasiHapus.jenis === 'kelas') {
        await hapusKelas(konfirmasiHapus.id);
        info('Kelas dihapus');
        if (Number(kelasId) === Number(konfirmasiHapus.id)) setKelasId(null);
        await muatKelas();
      } else {
        await hapusSiswa(konfirmasiHapus.id);
        info('Siswa dihapus');
        await Promise.all([muatSiswa(kelasId), muatKelas()]);
      }
      setKonfirmasiHapus(null);
    } catch (err) {
      info(err.message || 'Gagal menghapus data', 'gagal');
    } finally {
      setSedangSimpan(false);
    }
  };

  // === Bagi Tim Acak ===
  const bagiTim = async () => {
    if (siswaKelas.length === 0) return;
    setSedangSimpan(true);
    try {
      const acak = acakArr(siswaKelas);
      await Promise.all(
        acak.map((s, i) => ubahSiswa(s.id, { tim_default: KODE_TIM[i % KODE_TIM.length] }))
      );
      info('Tim dibagi acak ke A–D');
      await muatSiswa(kelasId);
    } catch (err) {
      info(err.message || 'Gagal membagi tim acak', 'gagal');
    } finally {
      setSedangSimpan(false);
    }
  };

  // === Impor CSV (kolom nama,nis) ===
  const prosesCsv = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !kelasId) return;

    try {
      const teks = await file.text();
      const baris = teks
        .split(/\r?\n/)
        .map((b) => b.trim())
        .filter(Boolean);

      if (baris.length === 0) {
        info('File CSV kosong', 'gagal');
        return;
      }

      const pemisah = baris[0].includes(';') ? ';' : ',';
      const dataBaris = baris.filter((b, idx) => {
        if (idx === 0) {
          const lower = b.toLowerCase();
          if (lower.includes('nama') && lower.includes('nis')) return false;
        }
        return true;
      });

      setSedangSimpan(true);
      let berhasil = 0;
      const gagal = [];

      for (let i = 0; i < dataBaris.length; i++) {
        const bagian = dataBaris[i].split(pemisah).map((x) => x.replace(/^"|"$/g, '').trim());
        const [nama, nis, tim] = bagian;
        if (!nama || !nis) {
          gagal.push({ baris: dataBaris[i], pesan: 'Kolom nama/nis kosong' });
          continue;
        }
        try {
          await simpanSiswa(kelasId, {
            nama,
            nis,
            ...(tim && KODE_TIM.includes(tim.toUpperCase()) ? { tim_default: tim.toUpperCase() } : {}),
          });
          berhasil += 1;
        } catch (err) {
          gagal.push({ baris: `${nama} (${nis})`, pesan: err.message });
        }
      }

      setHasilImpor({ berhasil, gagal });
      await Promise.all([muatSiswa(kelasId), muatKelas()]);
    } catch (err) {
      info(err.message || 'Gagal membaca file CSV', 'gagal');
    } finally {
      setSedangSimpan(false);
    }
  };

  return (
    <div className="ks">
      <style>{css}</style>

      <div className="ks-top-head">
        <div>
          <h1 className="ks-title">
            Kelas & <span>siswa</span>
          </h1>
          <p className="ks-sub">
            Siswa bergabung ke kelas dengan kode gabung. Tim default dipakai otomatis di Rebut Sawah.
          </p>
        </div>
      </div>

      <KondisiHalaman
        memuat={memuatKelas}
        error={errorKelas}
        kosong={!memuatKelas && !errorKelas && daftarKelas.length === 0}
        pesanKosong="Belum ada kelas. Buat kelas pertama untuk mulai menambahkan siswa."
        teksAksiKosong="+ Buat kelas pertama"
        onAksiKosong={() => setModalKelas({ nama: '', tahun_ajaran: '2026/2027' })}
        onCobaLagi={muatKelas}
      />

      {!memuatKelas && !errorKelas && daftarKelas.length > 0 && (
        <>
          <div className="ks-stats">
            {[
              ['🏫', daftarKelas.length, 'Total kelas'],
              ['👥', totalSiswaSemua, 'Total siswa'],
              ['✅', aktifKelas, 'Aktif di kelas ini'],
              ['⏳', siswaKelas.length - aktifKelas, 'Belum login di kelas ini'],
            ].map(([ic, n, l]) => (
              <div className="ks-stat" key={l}>
                <div className="ks-stat-ic">{ic}</div>
                <div>
                  <b>{n}</b>
                  <small>{l}</small>
                </div>
              </div>
            ))}
          </div>

          <div className="ks-grid">
            <aside className="ks-side">
              <div className="ks-head">
                <h3>Kelas saya</h3>
                <button
                  type="button"
                  className="ks-btn primary sm"
                  onClick={() => setModalKelas({ nama: '', tahun_ajaran: '2026/2027' })}
                >
                  + Kelas
                </button>
              </div>
              {daftarKelas.map((k) => (
                <div
                  key={k.id}
                  className={`ks-kelas ${Number(k.id) === Number(kelasId) ? 'on' : ''}`}
                  onClick={() => pilihKelas(k.id)}
                >
                  <div className="ks-kelas-top">
                    <span>🏫 {k.nama}</span>
                    <em>{k.jumlah_siswa ?? 0} siswa</em>
                  </div>
                  <small>Tahun ajaran {k.tahun_ajaran}</small>
                  <div className="ks-kode-row">
                    <small style={{ marginTop: 0 }}>
                      Kode: <span className="ks-kode">{k.kode_gabung}</span>
                    </small>
                    <button
                      type="button"
                      className="ks-copy"
                      onClick={(e) => salinKode(e, k.kode_gabung)}
                    >
                      Salin
                    </button>
                  </div>
                  <div className="ks-bar">
                    <i style={{ width: `${(Number(k.jumlah_siswa || 0) / maxKelas) * 100}%` }} />
                  </div>
                </div>
              ))}
            </aside>

            {kelas && (
              <section className="ks-main">
                <div
                  className="ks-banner"
                  style={{ background: `linear-gradient(120deg, ${warnaBanner[0]}, ${warnaBanner[1]})` }}
                >
                  <div>
                    <h2>🏫 {kelas.nama}</h2>
                    <p>
                      Tahun ajaran {kelas.tahun_ajaran} · {siswaKelas.length} siswa · kode{' '}
                      <b>{kelas.kode_gabung}</b>
                    </p>
                  </div>
                  <div className="ks-mini">
                    <div>
                      <b>{rataNilai}</b>
                      <small>Rata-rata nilai</small>
                    </div>
                    <div>
                      <b>{totalXp.toLocaleString('id-ID')}</b>
                      <small>Total XP</small>
                    </div>
                    <div>
                      <b>
                        {aktifKelas}/{siswaKelas.length}
                      </b>
                      <small>Akun aktif</small>
                    </div>
                  </div>
                </div>

                <div className="ks-two">
                  <div className="ks-box">
                    <h4>🏆 Bintang kelas</h4>
                    {top3.length === 0 ? (
                      <small>Belum ada siswa di kelas ini.</small>
                    ) : (
                      top3.map((s, i) => (
                        <div className="ks-top" key={s.id}>
                          <span className="ks-medal">{MEDALI[i]}</span>
                          <span className="ks-av" style={{ background: warnaAv(s.nama) }}>
                            {inisial(s.nama)}
                          </span>
                          <div>
                            <b>{s.nama}</b>
                            <small>
                              {Number(s.xp || 0).toLocaleString('id-ID')} XP · Lv {level(s.xp)}
                            </small>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                  <div className="ks-box">
                    <h4>⚔️ Papan skor tim</h4>
                    {papanTim.map((t) => (
                      <div className="ks-tl" key={t.kode}>
                        <div className="ks-tl-top">
                          <span>
                            {t.ikon} {t.nama} <small>({t.anggota})</small>
                          </span>
                          <b>{t.xp.toLocaleString('id-ID')}</b>
                        </div>
                        <div className="ks-tl-bar">
                          <i style={{ width: `${(t.xp / maxTim) * 100}%`, backgroundColor: t.bg }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="ks-actions">
                  <button
                    type="button"
                    className="ks-btn"
                    onClick={() =>
                      setModalKelas({ id: kelas.id, nama: kelas.nama, tahun_ajaran: kelas.tahun_ajaran })
                    }
                  >
                    ✏️ Edit kelas
                  </button>
                  <button
                    type="button"
                    className="ks-btn del"
                    onClick={() =>
                      setKonfirmasiHapus({ jenis: 'kelas', id: kelas.id, label: kelas.nama })
                    }
                  >
                    🗑️ Hapus kelas
                  </button>
                  <input
                    ref={inputCsvRef}
                    type="file"
                    accept=".csv,text/csv"
                    className="hidden"
                    onChange={prosesCsv}
                  />
                  <button
                    type="button"
                    className="ks-btn"
                    disabled={sedangSimpan}
                    onClick={() => inputCsvRef.current?.click()}
                  >
                    📥 Impor CSV
                  </button>
                  <button
                    type="button"
                    className="ks-btn orange"
                    disabled={sedangSimpan || siswaKelas.length === 0}
                    onClick={bagiTim}
                  >
                    🎲 Bagi tim acak
                  </button>
                  <button
                    type="button"
                    className="ks-btn primary"
                    onClick={() => setModalSiswa({ nama: '', nis: '', tim_default: '' })}
                  >
                    ＋ Tambah siswa
                  </button>
                </div>

                {memuatSiswa ? (
                  <div className="ks-empty">Memuat…</div>
                ) : errorSiswa ? (
                  <div className="ks-empty">
                    <p style={{ color: '#e0384f', marginBottom: 10 }}>{errorSiswa}</p>
                    <button type="button" className="ks-btn" onClick={() => muatSiswa(kelasId)}>
                      Coba lagi
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="ks-filter">
                      <input
                        className="ks-search"
                        placeholder="🔍 Cari nama atau NIS..."
                        value={q}
                        onChange={(e) => {
                          setQ(e.target.value);
                          setPage(1);
                        }}
                      />
                      <select
                        className="ks-select"
                        value={statusF}
                        onChange={(e) => {
                          setStatusF(e.target.value);
                          setPage(1);
                        }}
                      >
                        <option value="Semua">Semua status</option>
                        <option value="Aktif">Aktif</option>
                        <option value="Belum login">Belum login</option>
                      </select>
                      <select
                        className="ks-select"
                        value={urut}
                        onChange={(e) => setUrut(e.target.value)}
                      >
                        <option value="nama">Urut: Nama A-Z</option>
                        <option value="xp">Urut: XP tertinggi</option>
                        <option value="nilai">Urut: Nilai tertinggi</option>
                      </select>
                    </div>

                    <div className="ks-chips">
                      <button
                        type="button"
                        className={`ks-chip ${timF === 'Semua' ? 'on' : ''}`}
                        onClick={() => {
                          setTimF('Semua');
                          setPage(1);
                        }}
                      >
                        Semua tim
                      </button>
                      {KODE_TIM.map((kode) => (
                        <button
                          type="button"
                          key={kode}
                          className={`ks-chip ${timF === kode ? 'on' : ''}`}
                          onClick={() => {
                            setTimF(kode);
                            setPage(1);
                          }}
                        >
                          {TIM[kode].ikon} {TIM[kode].nama}
                        </button>
                      ))}
                    </div>

                    <div className="ks-scroll">
                      <table className="ks-table">
                        <thead>
                          <tr>
                            <th>No</th>
                            <th>Nama</th>
                            <th>NIS</th>
                            <th>Tim</th>
                            <th>Level / XP</th>
                            <th>Nilai</th>
                            <th>Akun</th>
                            <th style={{ textAlign: 'right' }}>Aksi</th>
                          </tr>
                        </thead>
                        <tbody>
                          {tampil.map((s, i) => {
                            const tim = infoTim(s.tim_default);
                            const xp = Number(s.xp || 0);
                            const akun = statusAkun(s);
                            return (
                              <tr key={s.id}>
                                <td className="ks-no">{(hal - 1) * PER_PAGE + i + 1}</td>
                                <td>
                                  <div className="ks-nama">
                                    <span className="ks-av" style={{ background: warnaAv(s.nama) }}>
                                      {inisial(s.nama)}
                                    </span>
                                    <div>
                                      <b>{s.nama}</b>
                                      <small>{s.jumlah_sesi ?? 0} sesi diikuti</small>
                                    </div>
                                  </div>
                                </td>
                                <td className="ks-nis">{s.nis}</td>
                                <td>
                                  <span
                                    className="ks-tim"
                                    style={{ backgroundColor: tim.bg, color: tim.fg }}
                                  >
                                    {tim.ikon} {tim.nama}
                                  </span>
                                </td>
                                <td>
                                  <div className="ks-lv">
                                    <span className="ks-lv-b">Lv {level(xp)}</span>
                                    <div className="ks-xpbar">
                                      <i style={{ width: `${((xp % 500) / 500) * 100}%` }} />
                                    </div>
                                    <small>{xp.toLocaleString('id-ID')} XP</small>
                                  </div>
                                </td>
                                <td>
                                  {s.nilai === null || s.nilai === undefined ? (
                                    '–'
                                  ) : (
                                    <span className={`ks-nilai n-${kelasNilai(s.nilai)}`}>
                                      {s.nilai}
                                    </span>
                                  )}
                                </td>
                                <td>
                                  <span className={`ks-akun ${akun === 'Aktif' ? 'ok' : 'no'}`}>
                                    {akun}
                                  </span>
                                </td>
                                <td>
                                  <div className="ks-row-act">
                                    <button
                                      type="button"
                                      className="ks-btn sm edit"
                                      onClick={() =>
                                        setModalSiswa({
                                          id: s.id,
                                          nama: s.nama,
                                          nis: s.nis,
                                          tim_default: s.tim_default,
                                        })
                                      }
                                    >
                                      ✏️ Edit
                                    </button>
                                    <button
                                      type="button"
                                      className="ks-btn sm del"
                                      onClick={() =>
                                        setKonfirmasiHapus({
                                          jenis: 'siswa',
                                          id: s.id,
                                          label: s.nama,
                                        })
                                      }
                                    >
                                      🗑️ Hapus
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                      {tampil.length === 0 && (
                        <div className="ks-empty">
                          {siswaKelas.length === 0
                            ? 'Belum ada siswa di kelas ini. Klik "+ Tambah siswa" atau "Impor CSV".'
                            : 'Tidak ada siswa yang cocok 😕'}
                        </div>
                      )}
                    </div>

                    <div className="ks-page">
                      <span>
                        Menampilkan {tampil.length} dari {hasil.length} siswa
                      </span>
                      <div className="ks-pager">
                        <button
                          type="button"
                          className="ks-pg"
                          disabled={hal === 1}
                          onClick={() => setPage(hal - 1)}
                        >
                          ‹
                        </button>
                        {nomorHalaman.map((n, i) =>
                          n === '…' ? (
                            <span key={`d${i}`}>…</span>
                          ) : (
                            <button
                              type="button"
                              key={n}
                              className={`ks-pg ${n === hal ? 'on' : ''}`}
                              onClick={() => setPage(n)}
                            >
                              {n}
                            </button>
                          )
                        )}
                        <button
                          type="button"
                          className="ks-pg"
                          disabled={hal === totalPage}
                          onClick={() => setPage(hal + 1)}
                        >
                          ›
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </section>
            )}
          </div>
        </>
      )}

      {/* Modal Tambah / Edit Kelas */}
      <Modal
        terbuka={Boolean(modalKelas)}
        judul={modalKelas?.id ? 'Edit kelas' : 'Tambah kelas'}
        subjudul="Format tahun ajaran: 2026/2027"
        onTutup={() => setModalKelas(null)}
      >
        {modalKelas && (
          <form onSubmit={simpanFormKelas} className="space-y-3">
            <div>
              <label htmlFor="kelas-nama" className="block text-xs font-semibold text-slate-700 mb-1">
                Nama kelas *
              </label>
              <input
                id="kelas-nama"
                type="text"
                maxLength={40}
                placeholder="Contoh: X IPA 1"
                value={modalKelas.nama}
                onChange={(e) => setModalKelas({ ...modalKelas, nama: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label htmlFor="kelas-ta" className="block text-xs font-semibold text-slate-700 mb-1">
                Tahun ajaran *
              </label>
              <input
                id="kelas-ta"
                type="text"
                placeholder="2026/2027"
                value={modalKelas.tahun_ajaran}
                onChange={(e) => setModalKelas({ ...modalKelas, tahun_ajaran: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setModalKelas(null)}>
                Batal
              </Button>
              <Button type="submit" disabled={sedangSimpan}>
                {sedangSimpan ? 'Menyimpan…' : 'Simpan'}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Modal Tambah / Edit Siswa */}
      <Modal
        terbuka={Boolean(modalSiswa)}
        judul={modalSiswa?.id ? 'Edit siswa' : 'Tambah siswa'}
        subjudul="NIS berupa angka 5–20 digit"
        onTutup={() => setModalSiswa(null)}
      >
        {modalSiswa && (
          <form onSubmit={simpanFormSiswa} className="space-y-3">
            <div>
              <label htmlFor="siswa-nama" className="block text-xs font-semibold text-slate-700 mb-1">
                Nama lengkap *
              </label>
              <input
                id="siswa-nama"
                type="text"
                value={modalSiswa.nama}
                onChange={(e) => setModalSiswa({ ...modalSiswa, nama: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label htmlFor="siswa-nis" className="block text-xs font-semibold text-slate-700 mb-1">
                NIS *
              </label>
              <input
                id="siswa-nis"
                type="text"
                value={modalSiswa.nis}
                onChange={(e) => setModalSiswa({ ...modalSiswa, nis: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label htmlFor="siswa-tim" className="block text-xs font-semibold text-slate-700 mb-1">
                Tim default
              </label>
              <select
                id="siswa-tim"
                value={modalSiswa.tim_default}
                onChange={(e) => setModalSiswa({ ...modalSiswa, tim_default: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {!modalSiswa.id && <option value="">Otomatis (tim paling sedikit)</option>}
                {KODE_TIM.map((kode) => (
                  <option key={kode} value={kode}>
                    Tim {kode} · {TIM[kode].nama}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setModalSiswa(null)}>
                Batal
              </Button>
              <Button type="submit" disabled={sedangSimpan}>
                {sedangSimpan ? 'Menyimpan…' : 'Simpan'}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Modal Konfirmasi Hapus */}
      <Modal
        terbuka={Boolean(konfirmasiHapus)}
        judul={konfirmasiHapus?.jenis === 'kelas' ? 'Hapus kelas?' : 'Hapus siswa?'}
        onTutup={() => setKonfirmasiHapus(null)}
      >
        <p className="text-sm text-slate-600">
          Yakin ingin menghapus <b className="text-slate-900">{konfirmasiHapus?.label}</b>?
          {konfirmasiHapus?.jenis === 'kelas' && ' Semua siswa dan sesi di kelas ini ikut terhapus.'}
        </p>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={() => setKonfirmasiHapus(null)}>
            Batal
          </Button>
          <Button type="button" variant="danger" disabled={sedangSimpan} onClick={eksekusiHapus}>
            {sedangSimpan ? 'Menghapus…' : 'Ya, hapus'}
          </Button>
        </div>
      </Modal>

      {/* Modal Ringkasan Impor CSV */}
      <Modal
        terbuka={Boolean(hasilImpor)}
        judul="Hasil impor CSV"
        onTutup={() => setHasilImpor(null)}
      >
        {hasilImpor && (
          <div className="space-y-3 text-sm">
            <p>
              Berhasil ditambahkan: <b className="text-emerald-700">{hasilImpor.berhasil} siswa</b> ·
              Gagal: <b className="text-rose-600">{hasilImpor.gagal.length} baris</b>
            </p>
            {hasilImpor.gagal.length > 0 && (
              <ul className="max-h-48 overflow-y-auto border border-rose-200 bg-rose-50 rounded-xl p-3 space-y-1 text-xs text-rose-700">
                {hasilImpor.gagal.map((g, i) => (
                  <li key={i}>
                    <b>{g.baris}</b>: {g.pesan}
                  </li>
                ))}
              </ul>
            )}
            <div className="flex justify-end">
              <Button type="button" onClick={() => setHasilImpor(null)}>
                Tutup
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Toast pesan={toast?.pesan} tipe={toast?.tipe} onTutup={() => setToast(null)} />
    </div>
  );
}

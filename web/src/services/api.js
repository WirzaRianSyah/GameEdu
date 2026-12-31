// Satu-satunya tempat panggilan HTTP ke backend API DOLAN.
// Kalau VITE_API_URL kosong, pakai host halaman ini + port 3000 (HP yang membuka http://<IP laptop>:5173 ikut benar).
const BASE_DEFAULT =
  typeof window !== 'undefined'
    ? `${window.location.protocol}//${window.location.hostname}:3000`
    : 'http://localhost:3000';
export const API_BASE = (import.meta.env.VITE_API_URL || BASE_DEFAULT).replace(/\/+$/, '');
const BASE = API_BASE;

export const KUNCI_TOKEN = 'dolan_token';
export const KUNCI_GURU = 'dolan_guru';
export const KUNCI_TOKEN_ARENA = 'tokenArena';
export const KUNCI_INFO_ARENA = 'arena_info';
export const KUNCI_TOKEN_SISWA = 'tokenSiswa';
export const KUNCI_INFO_SISWA = 'siswa_info';

function sedangDiArena() {
  return typeof window !== 'undefined' && window.location.pathname.startsWith('/arena');
}

function sedangDiMain() {
  return typeof window !== 'undefined' && window.location.pathname.startsWith('/main');
}

export function ambilTokenSiswa() {
  try {
    return localStorage.getItem(KUNCI_TOKEN_SISWA) || '';
  } catch {
    return '';
  }
}

export function ambilInfoSiswa() {
  try {
    return JSON.parse(localStorage.getItem(KUNCI_INFO_SISWA)) || null;
  } catch {
    return null;
  }
}

export function simpanSesiSiswa(token, siswa) {
  try {
    localStorage.setItem(KUNCI_TOKEN_SISWA, token);
    if (siswa) localStorage.setItem(KUNCI_INFO_SISWA, JSON.stringify(siswa));
  } catch {
    // Abaikan
  }
}

export function hapusSesiSiswa() {
  try {
    localStorage.removeItem(KUNCI_TOKEN_SISWA);
    localStorage.removeItem(KUNCI_INFO_SISWA);
  } catch {
    // Abaikan
  }
}

export function ambilTokenGuru() {
  try {
    return localStorage.getItem(KUNCI_TOKEN) || '';
  } catch {
    return '';
  }
}

export function ambilTokenArena() {
  try {
    return localStorage.getItem(KUNCI_TOKEN_ARENA) || '';
  } catch {
    return '';
  }
}

// Untuk area /arena: pakai tokenArena dulu, kalau kosong pakai token guru di browser yang sama
export function ambilToken() {
  if (sedangDiMain()) return ambilTokenSiswa();
  if (sedangDiArena()) {
    return ambilTokenArena() || ambilTokenGuru();
  }
  return ambilTokenGuru();
}

export function ambilInfoArena() {
  try {
    const infoArena = JSON.parse(localStorage.getItem(KUNCI_INFO_ARENA));
    if (infoArena) return infoArena;
    const guruLokal = JSON.parse(localStorage.getItem(KUNCI_GURU));
    return guruLokal ? { guru: guruLokal, sumber: 'guru' } : null;
  } catch {
    return null;
  }
}

export function simpanSesiAuth(token, guru) {
  try {
    localStorage.setItem(KUNCI_TOKEN, token);
    if (guru) localStorage.setItem(KUNCI_GURU, JSON.stringify(guru));
  } catch {
    // Abaikan jika penyimpanan browser diblokir
  }
}

export function hapusSesiAuth() {
  try {
    localStorage.removeItem(KUNCI_TOKEN);
    localStorage.removeItem(KUNCI_GURU);
  } catch {
    // Abaikan
  }
}

export function simpanSesiArena(token, info) {
  try {
    localStorage.setItem(KUNCI_TOKEN_ARENA, token);
    if (info) localStorage.setItem(KUNCI_INFO_ARENA, JSON.stringify(info));
  } catch {
    // Abaikan
  }
}

export function hapusSesiArena() {
  try {
    localStorage.removeItem(KUNCI_TOKEN_ARENA);
    localStorage.removeItem(KUNCI_INFO_ARENA);
  } catch {
    // Abaikan
  }
}

async function panggil(url, opsi = {}) {
  const { pakaiToken = true, tokenOverride = '', ...fetchOpsi } = opsi;
  const token = tokenOverride || (pakaiToken ? ambilToken() : '');
  const headers = {
    ...(fetchOpsi.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(fetchOpsi.headers || {}),
  };

  let res;
  try {
    res = await fetch(`${BASE}${url}`, { ...fetchOpsi, headers });
  } catch {
    throw new Error(
      'Tidak bisa terhubung ke server API. Pastikan API sudah dijalankan (npm run dev di folder api)'
    );
  }

  let json = null;
  try {
    json = await res.json();
  } catch {
    json = {};
  }

  // Untuk endpoint berautentikasi, status 401 berarti token habis/tidak valid
  if (res.status === 401 && pakaiToken && url !== '/api/auth/login') {
    if (sedangDiMain()) {
      hapusSesiSiswa();
      if (typeof window !== 'undefined' && window.location.pathname !== '/main') {
        window.location.href = '/main';
      }
    } else if (sedangDiArena()) {
      hapusSesiArena();
      if (!ambilTokenGuru() && typeof window !== 'undefined' && window.location.pathname !== '/arena') {
        window.location.href = '/arena';
      }
    } else {
      hapusSesiAuth();
      if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    throw new Error(json?.pesan || 'Sesi login habis, silakan login ulang');
  }

  if (!res.ok) {
    const err = new Error(json?.pesan || `Permintaan gagal (${res.status})`);
    err.status = res.status;
    throw err;
  }

  return json?.data;
}

// === Auth & Pairing Smartboard ===
export const login = (email, password) =>
  panggil('/api/auth/login', {
    method: 'POST',
    pakaiToken: false,
    body: JSON.stringify({ email, password }),
  });

export const pairingSmartboard = (body, tokenGuru) =>
  panggil('/api/auth/pairing', {
    method: 'POST',
    ...(tokenGuru ? { tokenOverride: tokenGuru } : {}),
    body: JSON.stringify(body),
  });

export const cekPairing = (kode) =>
  panggil(`/api/auth/pairing/${encodeURIComponent(kode)}`, { pakaiToken: false });

// === Profil Guru ===
export const ambilProfil = () => panggil('/api/guru/profil');

export const simpanProfil = (body) =>
  panggil('/api/guru/profil', { method: 'PUT', body: JSON.stringify(body) });

export const gantiPassword = (body) =>
  panggil('/api/guru/password', { method: 'PUT', body: JSON.stringify(body) });

// === Kuis ===
export const ambilDaftarKuis = () => panggil('/api/kuis');

export const ambilKuis = (id) => panggil(`/api/kuis/${id}`);

export const simpanKuis = (body) =>
  panggil('/api/kuis', { method: 'POST', body: JSON.stringify(body) });

export const ubahKuis = (id, body) =>
  panggil(`/api/kuis/${id}`, { method: 'PUT', body: JSON.stringify(body) });

export const hapusKuis = (id) =>
  panggil(`/api/kuis/${id}`, { method: 'DELETE' });

// === Soal ===
export function ambilSoal(idAtauFilter) {
  if (idAtauFilter && typeof idAtauFilter === 'object') {
    const params = new URLSearchParams();
    if (idAtauFilter.kuis_id) params.set('kuis_id', idAtauFilter.kuis_id);
    const qs = params.toString();
    return panggil(`/api/soal${qs ? `?${qs}` : ''}`);
  }
  if (idAtauFilter !== undefined && idAtauFilter !== null && idAtauFilter !== '') {
    return panggil(`/api/soal/${idAtauFilter}`);
  }
  return panggil('/api/soal');
}

export const simpanSoal = (body) =>
  panggil('/api/soal', { method: 'POST', body: JSON.stringify(body) });

export const ubahSoal = (id, body) =>
  panggil(`/api/soal/${id}`, { method: 'PUT', body: JSON.stringify(body) });

export const hapusSoal = (id) =>
  panggil(`/api/soal/${id}`, { method: 'DELETE' });

// === Kelas ===
export const ambilDaftarKelas = () => panggil('/api/kelas');

export const simpanKelas = (body) =>
  panggil('/api/kelas', { method: 'POST', body: JSON.stringify(body) });

export const ubahKelas = (id, body) =>
  panggil(`/api/kelas/${id}`, { method: 'PUT', body: JSON.stringify(body) });

export const hapusKelas = (id) =>
  panggil(`/api/kelas/${id}`, { method: 'DELETE' });

// === Siswa ===
export function ambilSiswaKelas(kelasId, { q, tim } = {}) {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (tim && tim !== 'Semua') params.set('tim', tim);
  const qs = params.toString();
  return panggil(`/api/kelas/${kelasId}/siswa${qs ? `?${qs}` : ''}`);
}

export const simpanSiswa = (kelasId, body) =>
  panggil(`/api/kelas/${kelasId}/siswa`, { method: 'POST', body: JSON.stringify(body) });

export const ubahSiswa = (id, body) =>
  panggil(`/api/siswa/${id}`, { method: 'PUT', body: JSON.stringify(body) });

export const hapusSiswa = (id) =>
  panggil(`/api/siswa/${id}`, { method: 'DELETE' });

// === Sesi Game & Smartboard ===
export function ambilDaftarSesi({ status, kelas_id } = {}) {
  const params = new URLSearchParams();
  if (status && status !== 'semua') params.set('status', status);
  if (kelas_id) params.set('kelas_id', kelas_id);
  const qs = params.toString();
  return panggil(`/api/sesi${qs ? `?${qs}` : ''}`);
}

export const ambilSesi = (id) => panggil(`/api/sesi/${id}`);

export const ambilSesiByKode = (kode) =>
  panggil(`/api/sesi/kode/${encodeURIComponent(kode)}`);

export const simpanSesi = (body) =>
  panggil('/api/sesi', { method: 'POST', body: JSON.stringify(body) });

export const ubahSesi = (id, body) =>
  panggil(`/api/sesi/${id}`, { method: 'PUT', body: JSON.stringify(body) });

export const hapusSesi = (id) =>
  panggil(`/api/sesi/${id}`, { method: 'DELETE' });

export const ubahPetak = (sesiId, petakId, timPemilik) =>
  panggil(`/api/sesi/${sesiId}/petak/${petakId}`, {
    method: 'PUT',
    body: JSON.stringify({ tim_pemilik: timPemilik }),
  });

export const simpanHasil = (sesiId, body) =>
  panggil(`/api/sesi/${sesiId}/hasil`, { method: 'POST', body: JSON.stringify(body) });

// === Laporan ===
export const ambilLaporanKelas = (kelasId) => panggil(`/api/laporan/kelas/${kelasId}`);

export const ambilLaporanSesi = (sesiId) => panggil(`/api/laporan/sesi/${sesiId}`);

// === Mobile Siswa (halaman uji /main) ===
export const masukSiswa = (kodeKelas, nis) =>
  panggil('/api/mobile/masuk', {
    method: 'POST',
    pakaiToken: false,
    body: JSON.stringify({ kodeKelas, nis }),
  });

export const ambilBerandaSiswa = () => panggil('/api/mobile/beranda');

export const gabungSesiSiswa = (kodeRoom) =>
  panggil('/api/mobile/sesi/gabung', { method: 'POST', body: JSON.stringify({ kodeRoom }) });

export const ambilLatihanSiswa = () => panggil('/api/mobile/latihan');

export const mulaiLatihanSiswa = (kuisId) =>
  panggil(`/api/mobile/latihan/${kuisId}/mulai`, { method: 'POST' });

export const jawabLatihanSiswa = (percobaanId, body) =>
  panggil(`/api/mobile/latihan/percobaan/${percobaanId}/jawab`, {
    method: 'POST',
    body: JSON.stringify(body),
  });

export const hasilLatihanSiswa = (percobaanId) =>
  panggil(`/api/mobile/latihan/percobaan/${percobaanId}/hasil`);

export const ambilPeringkatSiswa = (periode = 'semua') =>
  panggil(`/api/mobile/peringkat?periode=${encodeURIComponent(periode)}`);

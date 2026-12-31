# Dokumentasi API DOLAN

Alamat dasar: `http://localhost:3000/api` (atau IP laptop / server staging).

Semua respons memakai format yang sama:

```json
{ "data": { ... }, "pesan": "Teks untuk ditampilkan" }
```

Kalau gagal, `data` bernilai `null` dan `pesan` berisi alasannya.

| Kode | Arti |
| --- | --- |
| 200 | Berhasil |
| 201 | Data baru berhasil dibuat |
| 400 | Isi request salah (lihat `pesan`) |
| 401 | Belum login atau token tidak valid / kedaluwarsa |
| 403 | Token tidak memiliki akses (misalnya token peran `siswa`) |
| 404 | Data tidak ditemukan |
| 409 | Bentrok dengan data lain / aturan (mis. NIS dobel, kuis dipakai sesi, sesi sedang berlangsung) |
| 500 | Kesalahan di server |

Nama field memakai `snake_case`, sama dengan nama kolom database (`kelas_id`, `tim_default`).
Waktu dikirim sebagai teks `"YYYY-MM-DD HH:mm:ss"` (zona waktu server), dan nilai agregat angka (`SUM`, `AVG`, `ROUND`) dikirim sebagai angka (`decimalNumbers: true`).

## Autentikasi & Cara Memakai Token

Selain `/api/health`, `/api/auth/login`, dan `/api/auth/pairing/:kode`, semua endpoint wajib mengirim header:

```http
Authorization: Bearer <token>
```

Middleware `authGuru` menerima dua jenis token:
- Token **guru** (`{ id, peran: "guru" }`, masa berlaku 7 hari) dari `POST /api/auth/login`.
- Token **smartboard** (`{ smartboard_id, guru_id, peran: "smartboard" }`, masa berlaku 12 jam) dari `GET /api/auth/pairing/:kode`.

Token dengan peran `siswa` ditolak (`403`).

Contoh gagal tanpa token (`401`):
```json
{ "data": null, "pesan": "Silakan login dulu" }
```

Contoh gagal token salah / kedaluwarsa (`401`):
```json
{ "data": null, "pesan": "Sesi login habis, silakan login ulang" }
```

Warna tim (tidak boleh diubah, dipakai web & mobile):

| Tim | Nama | Latar | Teks |
| --- | --- | --- | --- |
| A | Komering | `#A5B4FC` | `#1E1B4B` |
| B | Ogan | `#FDBA74` | `#431407` |
| C | Lematang | `#5EEAD4` | `#042F2E` |
| D | Musi | `#F9A8D4` | `#500724` |

---

## Kesehatan Server

### GET /api/health

Tanpa token. Memeriksa API dan koneksi MySQL.

Berhasil (200):
```json
{ "data": { "status": "ok" }, "pesan": "API dan MySQL terhubung" }
```

> Server realtime Socket.io berjalan di alamat & port yang sama dengan API. Daftar event ada di [EVENTS.md](EVENTS.md).

---

## Auth & Pairing Smartboard

### POST /api/auth/login

Login guru (tanpa token). Pencarian email tidak peka huruf besar/kecil.

Body:
```json
{ "email": "guru@dolan.sch.id", "password": "password123" }
```

Berhasil (200):
```json
{
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "guru": {
      "id": 1,
      "nama": "Rizki Pratama, M.Pd.",
      "email": "guru@dolan.sch.id",
      "mapel": "Matematika",
      "sekolah": "SMAN 1 OKU Timur"
    }
  },
  "pesan": "Berhasil masuk"
}
```

Gagal (401):
```json
{ "data": null, "pesan": "Email atau password salah" }
```

### POST /api/auth/pairing

Dipanggil **web guru** (wajib `Authorization: Bearer <token>`). Menghubungkan smartboard dengan akun guru yang login. Kode yang sama dipakai lagi → data smartboard lama diperbarui.

Body:
```json
{ "kode_pairing": "K7Q-29D", "nama": "Smartboard Ruang XI IPA 2" }
```

Berhasil (201):
```json
{
  "data": { "id": 1, "guru_id": 1, "nama": "Smartboard Ruang XI IPA 2", "kode_pairing": "K7Q-29D",
            "terakhir_aktif": "2026-12-21 06:45:00", "guru_nama": "Rizki Pratama, M.Pd." },
  "pesan": "Smartboard \"Smartboard Ruang XI IPA 2\" berhasil terhubung"
}
```

Gagal (400):
```json
{ "data": null, "pesan": "Kode pairing harus seperti K7Q-29D" }
```

### GET /api/auth/pairing/:kode

Dipanggil **smartboard** (tanpa login), misalnya setiap 3 detik, sampai guru menghubungkan kodenya.

Berhasil (200):
```json
{
  "data": {
    "token": "eyJhbGciOi...",
    "smartboard": { "id": 1, "nama": "Smartboard Ruang XI IPA 2", "kode_pairing": "K7Q-29D" },
    "guru": { "id": 1, "nama": "Rizki Pratama, M.Pd." }
  },
  "pesan": "Smartboard terhubung"
}
```

Belum dihubungkan (404):
```json
{ "data": null, "pesan": "Kode belum dihubungkan oleh guru" }
```

---

## Profil Guru

Semua endpoint di bawah wajib header `Authorization: Bearer <token>`.

### GET /api/guru/profil

Mengambil profil guru yang sedang login (tanpa `password_hash`).

Berhasil (200):
```json
{
  "data": {
    "id": 1,
    "nama": "Rizki Pratama, M.Pd.",
    "email": "guru@dolan.sch.id",
    "mapel": "Matematika",
    "sekolah": "SMAN 1 OKU Timur",
    "created_at": "2026-12-21 06:40:00"
  },
  "pesan": "Profil guru berhasil diambil"
}
```

### PUT /api/guru/profil

Mengubah sebagian atau seluruh profil guru yang login: `nama` (3–100 karakter), `mapel` (maks. 60), `sekolah` (maks. 120), `email` (format valid).

Body:
```json
{ "nama": "Rizki Pratama, M.Pd.", "sekolah": "SMAN 1 OKU Timur" }
```

Berhasil (200): data profil guru terbaru, `"pesan": "Profil guru berhasil diperbarui"`.

Gagal (409):
```json
{ "data": null, "pesan": "Email sudah dipakai guru lain" }
```

### PUT /api/guru/password

Mengganti password guru yang login.

Body:
```json
{ "password_lama": "password123", "password_baru": "passwordbaru123" }
```

Berhasil (200):
```json
{ "data": { "id": 1 }, "pesan": "Password berhasil diperbarui" }
```

Gagal (400):
```json
{ "data": null, "pesan": "Password lama salah" }
```

Aturan: `password_baru` minimal 8 karakter.

---

## Kuis & Soal

Semua endpoint di bawah wajib header `Authorization: Bearer <token>` dan dibatasi per guru yang login (`req.guru.id`).

### GET /api/kuis
Daftar kuis milik guru beserta `jumlah_soal`.

### GET /api/kuis/:id
Detail kuis beserta daftar `soal` dan `opsi`.

### POST /api/kuis
Membuat kuis baru. `status` hanya boleh `'draf'` (default) atau `'siap'`.

Body:
```json
{ "judul": "Bab 4 · Peluang", "mapel": "Matematika", "bab": "Peluang", "kelas_sasaran": "XI", "status": "draf" }
```

Berhasil (201): detail kuis baru, `"pesan": "Kuis berhasil dibuat"`.

Gagal (400):
```json
{ "data": null, "pesan": "Status kuis hanya boleh 'draf' atau 'siap'" }
```

### PUT /api/kuis/:id
Mengubah kuis milik guru (`judul`, `mapel`, `bab`, `kelas_sasaran`, `status`).

### DELETE /api/kuis/:id
Menghapus kuis. Jika kuis masih dipakai oleh sesi game, akan gagal (`409`).

Gagal (409):
```json
{ "data": null, "pesan": "Data masih dipakai di sesi game, hapus sesinya dulu" }
```

### GET /api/soal
Daftar soal milik guru. Filter opsional `?kuis_id=1`.

### GET /api/soal/:id
Detail satu soal beserta `opsi`.

### POST /api/soal & PUT /api/soal/:id
Menyimpan atau memperbarui soal untuk tipe `pg`, `bs`, atau `isian`. Semua tipe wajib memiliki tepat satu kunci jawaban (`is_kunci: true`):
- `pg`: opsi A–D.
- `bs`: disimpan sebagai opsi `A` ("Benar") dan `B` ("Salah").
- `isian`: jawaban benar disimpan sebagai opsi `A` dengan `is_kunci: true`.

Contoh Body `bs`:
```json
{
  "kuis_id": 1,
  "tipe": "bs",
  "teks": "Bilangan prima terkecil adalah 2.",
  "bloom": "C1",
  "kesulitan": "mudah",
  "durasi_detik": 15,
  "opsi": [
    { "huruf": "A", "teks": "Benar", "is_kunci": true },
    { "huruf": "B", "teks": "Salah", "is_kunci": false }
  ]
}
```

Contoh Body `isian`:
```json
{
  "kuis_id": 1,
  "tipe": "isian",
  "teks": "Hasil dari 7 x 8 adalah?",
  "bloom": "C1",
  "kesulitan": "mudah",
  "durasi_detik": 20,
  "opsi": [
    { "huruf": "A", "teks": "56", "is_kunci": true }
  ]
}
```

Gagal tanpa tepat satu kunci (400):
```json
{ "data": null, "pesan": "Harus ada tepat satu kunci jawaban" }
```

### DELETE /api/soal/:id
Menghapus soal beserta opsinya.

---

## Kelas & Siswa

Semua endpoint di bawah wajib header `Authorization: Bearer <token>`.

### GET /api/kelas

Daftar kelas milik guru, dengan jumlah siswa dan jumlah sesi.

Berhasil (200):
```json
{
  "data": [
    { "id": 1, "guru_id": 1, "nama": "XI IPA 2", "tahun_ajaran": "2026/2027",
      "kode_gabung": "KLS-7Q2", "jumlah_siswa": 10, "jumlah_sesi": 2 }
  ],
  "pesan": "Daftar kelas berhasil diambil"
}
```

### GET /api/kelas/:id

Detail satu kelas (bentuk sama dengan satu item di atas).

Gagal (404):
```json
{ "data": null, "pesan": "Kelas tidak ditemukan" }
```

### POST /api/kelas

Membuat kelas. `kode_gabung` dibuat otomatis (format `KLS-XXX`) dan unik.

Body:
```json
{ "nama": "X IPA 1", "tahun_ajaran": "2026/2027" }
```

Berhasil (201):
```json
{
  "data": { "id": 3, "guru_id": 1, "nama": "X IPA 1", "tahun_ajaran": "2026/2027",
            "kode_gabung": "KLS-ZJA", "jumlah_siswa": 0, "jumlah_sesi": 0 },
  "pesan": "Kelas berhasil dibuat"
}
```

Gagal (400):
```json
{ "data": null, "pesan": "Format tahun ajaran harus seperti 2026/2027" }
```

Aturan: `nama` wajib (maks. 40 karakter), `tahun_ajaran` wajib dengan format `2026/2027`.

### PUT /api/kelas/:id

Mengubah `nama` dan/atau `tahun_ajaran` (boleh salah satu). `kode_gabung` tidak bisa diubah.

Body:
```json
{ "nama": "X IPA 1 (baru)" }
```

Berhasil (200): data kelas terbaru, `"pesan": "Kelas berhasil diperbarui"`.

### DELETE /api/kelas/:id

Menghapus kelas. **Siswa dan sesi di kelas ini ikut terhapus.**

Berhasil (200):
```json
{ "data": { "id": 3 }, "pesan": "Kelas berhasil dihapus" }
```

Gagal (409):
```json
{ "data": null, "pesan": "Kelas sedang memakai sesi yang berlangsung, selesaikan sesinya dulu" }
```

### GET /api/kelas/:id/siswa

Daftar siswa satu kelas, urut nama, beserta statistik `xp` (`SUM(peserta_sesi.poin) + SUM(latihan.skor)`), `nilai` (`ROUND(AVG(jawaban.benar)*100)`, `null` jika belum pernah menjawab), dan `jumlah_sesi`. Filter opsional: `?q=` (cari nama/NIS) dan `?tim=A`.

Berhasil (200):
```json
{
  "data": [
    { "id": 1, "kelas_id": 1, "nama": "Rara Anggraini", "nis": "20261001",
      "tim_default": "A", "login_terakhir": null, "xp": 1827, "nilai": 50, "jumlah_sesi": 1 }
  ],
  "pesan": "Daftar siswa berhasil diambil"
}
```

### POST /api/kelas/:id/siswa

Menambah siswa ke kelas. Kalau `tim_default` tidak diisi, siswa otomatis masuk tim yang anggotanya paling sedikit.

Body:
```json
{ "nama": "Budi Santoso", "nis": "20269001", "tim_default": "B" }
```

Berhasil (201):
```json
{
  "data": { "id": 21, "kelas_id": 1, "nama": "Budi Santoso", "nis": "20269001",
            "tim_default": "B", "login_terakhir": null, "kelas_nama": "XI IPA 2",
            "xp": 0, "nilai": null, "jumlah_sesi": 0 },
  "pesan": "Siswa berhasil ditambahkan"
}
```

Gagal (409):
```json
{ "data": null, "pesan": "NIS sudah dipakai siswa lain di kelas ini" }
```

Aturan: `nama` 3–100 karakter, `nis` angka 5–20 digit dan unik dalam satu kelas, `tim_default` A/B/C/D (huruf kecil diterima).

### GET /api/siswa/:id

Detail satu siswa, termasuk `kelas_nama`, `xp`, `nilai`, dan `jumlah_sesi`.

### PUT /api/siswa/:id

Mengubah sebagian data siswa. Isi `kelas_id` untuk memindahkan siswa ke kelas lain.

Body:
```json
{ "kelas_id": 2, "tim_default": "D" }
```

Berhasil (200): data siswa terbaru, `"pesan": "Data siswa berhasil diperbarui"`.

### DELETE /api/siswa/:id

Berhasil (200):
```json
{ "data": { "id": 21 }, "pesan": "Siswa berhasil dihapus" }
```

---

## Sesi Game & Smartboard

Semua endpoint di bawah wajib header `Authorization: Bearer <token>` (bisa token guru atau token smartboard).

Status sesi dan perubahan yang diizinkan:

| Dari | Boleh menjadi |
| --- | --- |
| `draf` | `terjadwal`, `berlangsung` |
| `terjadwal` | `draf`, `berlangsung` |
| `berlangsung` | `selesai` |
| `selesai` | — (tidak bisa diubah lagi) |

### GET /api/sesi

Daftar sesi milik guru. Filter opsional: `?status=terjadwal` dan `?kelas_id=1`.
Urutan: berlangsung → terjadwal → draf → selesai.

Berhasil (200):
```json
{
  "data": [
    { "id": 1, "guru_id": 1, "kuis_id": 1, "kelas_id": 1,
      "nama": "Speed Clash Barisan XI IPA 2", "template": "speed_clash", "mode": "arena",
      "kode_room": "482913", "status": "terjadwal", "jadwal": "2026-12-22 08:00:00",
      "mulai_at": null, "selesai_at": null,
      "kuis_judul": "Bab 3 · Barisan dan Deret", "kelas_nama": "XI IPA 2",
      "jumlah_soal": 4, "jumlah_peserta": 0 }
  ],
  "pesan": "Daftar sesi berhasil diambil"
}
```

### GET /api/sesi/kode/:kode

Detail lengkap satu sesi berdasarkan `kode_room` (sama dengan `GET /api/sesi/:id`, termasuk `peserta` dan `petak_sawah`), hanya milik guru yang login.

Gagal (404):
```json
{ "data": null, "pesan": "Sesi tidak ditemukan" }
```

### GET /api/sesi/:id

Detail satu sesi, ditambah `peserta` (urut poin tertinggi) dan `petak_sawah` (25 petak untuk template `rebut_sawah`, kosong untuk `speed_clash`).

```json
{
  "data": {
    "id": 2, "nama": "Rebut Sawah Bab 3", "template": "rebut_sawah", "kode_room": "663134",
    "status": "terjadwal", "...": "...",
    "peserta": [ { "siswa_id": 1, "nama": "Rara Anggraini", "nis": "20261001", "tim": "A", "poin": 0, "tereliminasi": 0 } ],
    "petak_sawah": [ { "id": 1, "sesi_id": 2, "baris": 1, "kolom": 1, "nilai": 200, "tim_pemilik": null } ]
  },
  "pesan": "Detail sesi berhasil diambil"
}
```

### POST /api/sesi

Membuat sesi. `kode_room` (6 angka) dibuat otomatis dan unik. Template `rebut_sawah` otomatis dibuatkan papan 5×5 (tengah 500, cincin dalam 300, pinggir 100/200).

Body:
```json
{ "nama": "Rebut Sawah Bab 3", "kuis_id": 1, "kelas_id": 1,
  "template": "rebut_sawah", "mode": "arena", "jadwal": "2026-12-22 08:00" }
```

| Field | Wajib | Keterangan |
| --- | --- | --- |
| `nama` | ya | maks. 100 karakter |
| `kuis_id` | ya | kuis milik guru, status `siap`, minimal 1 soal |
| `kelas_id` | ya | kelas milik guru |
| `template` | tidak | `speed_clash` (default) / `rebut_sawah` |
| `mode` | tidak | `arena` (default) / `latihan` |
| `jadwal` | tidak | `"2026-12-22 08:00"` atau `"2026-12-22T08:00"` |
| `status` | tidak | `draf` / `terjadwal`. Default: `terjadwal` kalau ada jadwal, selain itu `draf` |

Berhasil (201):
```json
{ "data": { "id": 3, "kode_room": "663134", "status": "terjadwal", "...": "..." },
  "pesan": "Sesi berhasil dibuat dengan kode room 663134" }
```

Gagal (400):
```json
{ "data": null, "pesan": "Kuis masih draf. Ubah status kuis menjadi \"siap\" dulu" }
```

### PUT /api/sesi/:id

Mengubah sebagian data sesi. Contoh memulai sesi:

```json
{ "status": "berlangsung" }
```

Aturan:
- Status mengikuti tabel di atas. `mulai_at` / `selesai_at` diisi otomatis saat status menjadi `berlangsung` / `selesai`.
- `terjadwal` wajib punya jadwal.
- `kuis_id`, `kelas_id`, `template`, `mode` tidak bisa diubah saat `berlangsung` (409).
- Ganti `template` ke `rebut_sawah` → papan dibuat; ke `speed_clash` → papan dihapus.
- Sesi `selesai` tidak bisa diubah sama sekali (409).

Gagal (409):
```json
{ "data": null, "pesan": "Status tidak bisa diubah dari 'terjadwal' ke 'selesai'" }
```

### PUT /api/sesi/:id/petak/:petakId

Mengubah pemilik petak sawah pada template `rebut_sawah` saat sesi berstatus `berlangsung`.

Body:
```json
{ "tim_pemilik": "A" }
```

Berhasil (200):
```json
{
  "data": { "id": 13, "sesi_id": 3, "baris": 3, "kolom": 3, "nilai": 500, "tim_pemilik": "A" },
  "pesan": "Petak sawah berhasil diperbarui"
}
```

Gagal jika bukan `rebut_sawah` (400):
```json
{ "data": null, "pesan": "Petak sawah hanya tersedia untuk template rebut_sawah" }
```

Gagal jika sesi belum `berlangsung` (409):
```json
{ "data": null, "pesan": "Petak sawah hanya bisa diubah saat sesi berlangsung" }
```

### POST /api/sesi/:id/hasil

Dikirim oleh smartboard saat permainan selesai (status sesi harus `berlangsung` atau `selesai`). Server otomatis memvalidasi anggota kelas & soal kuis, menghitung `benar` dan `poin` di server (Speed Clash: `500 + ROUND(500 * max(0, 1 - waktu_ms / (durasi_detik * 1000)))`; Rebut Sawah: `100` per jawaban benar), serta menimpa hasil lama sesi ini dalam satu transaksi.

Body:
```json
{
  "peserta": [
    { "siswa_id": 1, "tim": "A", "tereliminasi": false },
    { "siswa_id": 2, "tim": "B", "tereliminasi": false }
  ],
  "jawaban": [
    { "siswa_id": 1, "soal_id": 1, "opsi_id": 2, "isian": null, "waktu_ms": 4000, "yakin": "yakin" },
    { "siswa_id": 2, "soal_id": 3, "opsi_id": null, "isian": "3", "waktu_ms": 6000, "yakin": "cukup" }
  ]
}
```

Berhasil (200):
```json
{
  "data": { "peserta": 2, "jawaban": 2 },
  "pesan": "Hasil sesi berhasil disimpan"
}
```

Gagal jika status sesi `draf` / `terjadwal` (409):
```json
{ "data": null, "pesan": "Hasil hanya bisa dikirim untuk sesi yang sedang berlangsung atau sudah selesai" }
```

### DELETE /api/sesi/:id

Menghapus sesi beserta peserta, papan sawah, dan jawabannya. Sesi yang `berlangsung` tidak bisa dihapus (409).

---

## Laporan

Semua endpoint di bawah wajib header `Authorization: Bearer <token>`.

### GET /api/laporan/kelas/:id

Rekap hasil belajar satu kelas milik guru.

Berhasil (200):
```json
{
  "data": {
    "kelas": { "id": 1, "guru_id": 1, "nama": "XI IPA 2", "tahun_ajaran": "2026/2027", "kode_gabung": "KLS-7Q2", "jumlah_siswa": 10, "jumlah_sesi": 2 },
    "ringkasan": { "jumlah_siswa": 10, "sesi_selesai": 1, "jumlah_jawaban": 40, "akurasi": 63 },
    "bloom": [
      { "bloom": "C1", "persen_benar": 70, "jumlah_jawaban": 10 }
    ],
    "sesi": [
      { "id": 2, "nama": "Arena Barisan & Deret XI IPA 2", "template": "speed_clash", "mode": "arena", "kode_room": "739204", "status": "selesai", "jadwal": "2026-12-08 08:00:00", "mulai_at": "2026-12-08 08:05:00", "selesai_at": "2026-12-08 08:25:00", "kuis_judul": "Bab 3 · Barisan dan Deret", "peserta": 10, "akurasi": 63 }
    ],
    "siswa": [
      { "id": 1, "nama": "Rara Anggraini", "nis": "20261001", "tim": "A", "jumlah_jawaban": 4, "benar": 2, "akurasi": 50, "poin": 1827 }
    ],
    "soal_sulit": [
      { "soal_id": 4, "teks": "Tabungan naik Rp5.000...", "bloom": "C4", "tipe": "isian", "akurasi": 40, "jumlah_jawaban": 10, "yakin_tapi_salah": 2 }
    ]
  },
  "pesan": "Laporan kelas berhasil diambil"
}
```

Gagal (404):
```json
{ "data": null, "pesan": "Kelas tidak ditemukan" }
```

### GET /api/laporan/sesi/:id

Rekap detail satu sesi game milik guru.

Berhasil (200):
```json
{
  "data": {
    "sesi": { "id": 2, "nama": "Arena Barisan & Deret XI IPA 2", "template": "speed_clash", "status": "selesai", "...": "..." },
    "jumlah_soal": 4,
    "peserta": [
      { "siswa_id": 1, "nama": "Rara Anggraini", "nis": "20261001", "tim": "A", "poin": 1827, "tereliminasi": 0, "dijawab": 4, "benar": 2, "nilai": 50, "waktu_rata_ms": 9500 }
    ],
    "per_soal": [
      { "nomor": 1, "soal_id": 1, "teks": "Suku ke-5 barisan aritmetika...", "bloom": "C2", "persen_benar": 80, "jumlah_jawaban": 10 }
    ],
    "tim": [
      { "tim": "A", "poin": 5100, "anggota": 3 }
    ],
    "petak": []
  },
  "pesan": "Laporan sesi berhasil diambil"
}
```

Gagal (404):
```json
{ "data": null, "pesan": "Sesi tidak ditemukan" }
```

---

## Mobile Siswa

### Cara memakai token siswa

Selain `POST /api/mobile/masuk`, semua endpoint `/api/mobile/*` wajib mengirim header:

```http
Authorization: Bearer <tokenSiswa>
```

Token siswa berisi `{ siswa_id, kelas_id, peran: "siswa" }` (berlaku 30 hari). Token guru atau smartboard ditolak (`401`) di endpoint `/api/mobile/*`, dan sebaliknya token siswa ditolak (`403`) di endpoint guru/smartboard.

### POST /api/mobile/masuk

Masuk siswa menggunakan kode kelas dan NIS.

Body:
```json
{ "kodeKelas": "KLS-7Q2", "nis": "20261001" }
```

Berhasil (200):
```json
{
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "siswa": {
      "id": 1,
      "nama": "Rara Anggraini",
      "nis": "20261001",
      "kelas": "XI IPA 2",
      "kelas_id": 1,
      "tim": "A",
      "tim_nama": "Komering",
      "tim_warna": { "bg": "#A5B4FC", "fg": "#1E1B4B" }
    }
  },
  "pesan": "Berhasil masuk"
}
```

Gagal (404):
```json
{ "data": null, "pesan": "Kode kelas atau NIS tidak ditemukan" }
```

### GET /api/mobile/beranda

Mengambil sesi berlangsung di kelas siswa, statistik XP/level/akurasi, dan 3 latihan terakhir.

Berhasil (200):
```json
{
  "data": {
    "sesi_berlangsung": [
      { "id": 1, "nama": "Speed Clash Barisan XI IPA 2", "template": "speed_clash", "kode_room": "482913" }
    ],
    "statistik": {
      "xp": 1827,
      "level": 4,
      "akurasi": 50,
      "jumlah_sesi": 1,
      "jumlah_latihan": 0
    },
    "latihan_terakhir": []
  },
  "pesan": "Data beranda siswa berhasil diambil"
}
```

Gagal (401):
```json
{ "data": null, "pesan": "Silakan login dulu" }
```

### POST /api/mobile/sesi/gabung

Mendaftarkan siswa ke sesi game kelasnya menggunakan kode room tanpa membuat baris peserta dobel.

Body:
```json
{ "kodeRoom": "482913" }
```

Berhasil (200):
```json
{
  "data": {
    "id": 1,
    "nama": "Speed Clash Barisan XI IPA 2",
    "template": "speed_clash",
    "mode": "arena",
    "kode_room": "482913",
    "status": "terjadwal",
    "kuis_id": 1,
    "kelas_id": 1,
    "kuis_judul": "Bab 3 · Barisan dan Deret",
    "kelas_nama": "XI IPA 2",
    "jumlah_soal": 4,
    "tim": "A"
  },
  "pesan": "Berhasil bergabung ke sesi"
}
```

Gagal (404 / 409):
```json
{ "data": null, "pesan": "Sesi tidak ditemukan di kelas kamu" }
```

### GET /api/mobile/latihan

Menampilkan daftar kuis berstatus `siap` milik guru kelas siswa beserta skor terbaik siswa.

Berhasil (200):
```json
{
  "data": [
    {
      "id": 1,
      "judul": "Bab 3 · Barisan dan Deret",
      "mapel": "Matematika",
      "bab": "Bab 3 · Barisan dan deret",
      "jumlah_soal": 4,
      "skor_terbaik": 100
    }
  ],
  "pesan": "Daftar latihan berhasil diambil"
}
```

Gagal (401):
```json
{ "data": null, "pesan": "Token tidak valid untuk akses siswa" }
```

### POST /api/mobile/latihan/:kuisId/mulai

Memulai percobaan latihan baru dan mengirim daftar soal beserta opsi tanpa `is_kunci`.

Berhasil (201):
```json
{
  "data": {
    "percobaan_id": 1,
    "kuis_id": 1,
    "soal": [
      {
        "id": 1,
        "kuis_id": 1,
        "tipe": "pg",
        "teks": "Suku ke-5 barisan aritmetika 3, 7, 11, 15, ... adalah?",
        "bloom": "C2",
        "kesulitan": "mudah",
        "durasi_detik": 20,
        "opsi": [
          { "id": 1, "soal_id": 1, "huruf": "A", "teks": "15" },
          { "id": 2, "soal_id": 1, "huruf": "B", "teks": "19" }
        ]
      }
    ]
  },
  "pesan": "Latihan dimulai"
}
```

Gagal (404):
```json
{ "data": null, "pesan": "Kuis tidak ditemukan" }
```

### POST /api/mobile/latihan/percobaan/:id/jawab

Mengirim jawaban satu soal latihan untuk dinilai server dan memperoleh kunci serta pembahasannya.

Body:
```json
{ "soalId": 1, "opsiId": 2, "yakin": "yakin", "waktuMs": 4500 }
```

Berhasil (200):
```json
{
  "data": {
    "benar": true,
    "kunci": "B",
    "pembahasan": "a = 3, b = 4. U5 = 3 + (5 - 1) x 4 = 19"
  },
  "pesan": "Jawaban benar"
}
```

Gagal (409):
```json
{ "data": null, "pesan": "Soal ini sudah dijawab" }
```

### GET /api/mobile/latihan/percobaan/:id/hasil

Menampilkan nilai akhir, akurasi per level Bloom, nomor soal salah, dan menyimpan skor saat pertama kali dibuka.

Berhasil (200):
```json
{
  "data": {
    "percobaan_id": 1,
    "kuis_id": 1,
    "nilai": 75,
    "jumlah_benar": 3,
    "jumlah_soal": 4,
    "bloom": [
      { "bloom": "C2", "persen_benar": 100, "jumlah_jawaban": 1 }
    ],
    "nomor_salah": [4],
    "yakin_tapi_salah": 0
  },
  "pesan": "Hasil latihan berhasil diambil"
}
```

Gagal (404):
```json
{ "data": null, "pesan": "Percobaan latihan tidak ditemukan" }
```

### GET /api/mobile/peringkat

Menampilkan peringkat siswa dan tim A–D di kelas siswa berdasarkan `periode=minggu` atau `periode=semua`.

Berhasil (200):
```json
{
  "data": {
    "periode": "semua",
    "siswa": [
      { "peringkat": 1, "siswa_id": 4, "nama": "Dimas Pratama", "nis": "20261004", "tim": "D", "poin": 2839, "adalah_saya": false }
    ],
    "tim": [
      { "tim": "B", "nama": "Ogan", "warna": { "bg": "#FDBA74", "fg": "#431407" }, "poin": 6479, "anggota": 3 }
    ]
  },
  "pesan": "Peringkat kelas berhasil diambil"
}
```

Gagal (401):
```json
{ "data": null, "pesan": "Silakan login dulu" }
```

---

## Riwayat perubahan

| Tanggal | Endpoint | Perubahan |
| --- | --- | --- |
| 2026-12-10 | `/api/kelas`, `/api/siswa` | Endpoint kelas & siswa dibuat |
| 2026-12-10 | `/api/sesi`, `/api/auth/pairing` | Endpoint sesi game & pairing smartboard dibuat |
| 2026-12-10 | semua | Waktu dikirim sebagai teks `YYYY-MM-DD HH:mm:ss` (`dateStrings` di `db.js`) |
| 2026-12-21 | `/api/auth/login`, `/api/guru/*`, `/api/sesi/*`, `/api/laporan/*`, `/api/soal`, `/api/kelas/:id/siswa` | Auth JWT (`authGuru`), profil & password guru, soal `bs`/`isian`, statistik siswa + `decimalNumbers`, endpoint smartboard (`kode`, `petak`, `hasil`), laporan kelas & sesi, dan pembaruan error handler |
| 2026-12-25 | `/api/mobile/*` | Endpoint aplikasi mobile siswa (`authSiswa`, masuk, beranda, gabung sesi, latihan mandiri, peringkat) |
| 2026-12-25 | Socket.io (port API yang sama) | Permainan realtime: server memakai `http.createServer` + Socket.io (CORS mengikuti `CORS_ORIGIN`), token guru/smartboard/siswa lewat handshake `auth.token`. Event `room:join`, `room:player-joined`, `game:start`, `question:show` (tanpa kunci), `answer:submit` (waktu dihitung server), `answer:count`, `answer:reveal`, `answer:result`, `leaderboard:update`, `sawah:pick`, `sawah:update`, `question:next`, `game:end` (menyimpan hasil lewat fungsi yang sama dengan `POST /api/sesi/:id/hasil`, lalu status sesi `selesai`). Detail di [EVENTS.md](EVENTS.md). Variabel opsional baru `IP_LAN` di `api/.env` untuk alamat QR halaman siswa |

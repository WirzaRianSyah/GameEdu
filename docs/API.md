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
| 404 | Data tidak ditemukan |
| 409 | Bentrok dengan data lain / aturan (mis. NIS dobel, sesi sedang berlangsung) |
| 500 | Kesalahan di server |

Nama field memakai `snake_case`, sama dengan nama kolom database (`kelas_id`, `tim_default`).
Waktu dikirim sebagai teks `"YYYY-MM-DD HH:mm:ss"` (zona waktu server).

> **Sementara (sebelum login guru selesai):** data dibatasi per guru lewat `?guru_id=1` (GET) atau `"guru_id": 1` di body. Kalau tidak diisi, data baru dibuat untuk guru 1. Setelah middleware `authGuru` dipasang, guru dibaca dari token dan parameter ini tidak diperlukan.

Warna tim (tidak boleh diubah, dipakai web & mobile):

| Tim | Nama | Latar | Teks |
| --- | --- | --- | --- |
| A | Komering | `#A5B4FC` | `#1E1B4B` |
| B | Ogan | `#FDBA74` | `#431407` |
| C | Lematang | `#5EEAD4` | `#042F2E` |
| D | Musi | `#F9A8D4` | `#500724` |

---

## Kuis & Soal

_(ditulis oleh Ares)_

---

## Kelas & Siswa

### GET /api/kelas

Daftar kelas milik guru, dengan jumlah siswa dan jumlah sesi.

Berhasil (200):
```json
{
  "data": [
    { "id": 1, "guru_id": 1, "nama": "XI IPA 2", "tahun_ajaran": "2026/2027",
      "kode_gabung": "KLS-7Q2", "jumlah_siswa": 10, "jumlah_sesi": 1 }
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

Daftar siswa satu kelas, urut nama. Filter opsional: `?q=` (cari nama/NIS) dan `?tim=A`.

Berhasil (200):
```json
{
  "data": [
    { "id": 1, "kelas_id": 1, "nama": "Rara Anggraini", "nis": "20261001",
      "tim_default": "A", "login_terakhir": null }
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
            "tim_default": "B", "login_terakhir": null, "kelas_nama": "XI IPA 2" },
  "pesan": "Siswa berhasil ditambahkan"
}
```

Gagal (409):
```json
{ "data": null, "pesan": "NIS sudah dipakai siswa lain di kelas ini" }
```

Aturan: `nama` 3–100 karakter, `nis` angka 5–20 digit dan unik dalam satu kelas, `tim_default` A/B/C/D (huruf kecil diterima).

### GET /api/siswa/:id

Detail satu siswa, termasuk `kelas_nama`.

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

## Sesi Game

Status sesi dan perubahan yang diizinkan:

| Dari | Boleh menjadi |
| --- | --- |
| `draf` | `terjadwal`, `berlangsung` |
| `terjadwal` | `draf`, `berlangsung` |
| `berlangsung` | `selesai` |
| `selesai` | — (tidak bisa diubah lagi) |

### GET /api/sesi

Daftar sesi. Filter opsional: `?status=terjadwal` dan `?kelas_id=1`.
Urutan: berlangsung → terjadwal → draf → selesai.

Berhasil (200):
```json
{
  "data": [
    { "id": 1, "guru_id": 1, "kuis_id": 1, "kelas_id": 1,
      "nama": "Speed Clash Barisan XI IPA 2", "template": "speed_clash", "mode": "arena",
      "kode_room": "482913", "status": "terjadwal", "jadwal": "2026-12-11 08:00:00",
      "mulai_at": null, "selesai_at": null,
      "kuis_judul": "Bab 3 · Barisan dan Deret", "kelas_nama": "XI IPA 2",
      "jumlah_soal": 4, "jumlah_peserta": 0 }
  ],
  "pesan": "Daftar sesi berhasil diambil"
}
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
  "template": "rebut_sawah", "mode": "arena", "jadwal": "2026-12-11 08:00" }
```

| Field | Wajib | Keterangan |
| --- | --- | --- |
| `nama` | ya | maks. 100 karakter |
| `kuis_id` | ya | kuis milik guru, status `siap`, minimal 1 soal |
| `kelas_id` | ya | kelas milik guru |
| `template` | tidak | `speed_clash` (default) / `rebut_sawah` |
| `mode` | tidak | `arena` (default) / `latihan` |
| `jadwal` | tidak | `"2026-12-11 08:00"` atau `"2026-12-11T08:00"` |
| `status` | tidak | `draf` / `terjadwal`. Default: `terjadwal` kalau ada jadwal, selain itu `draf` |

Berhasil (201):
```json
{ "data": { "id": 2, "kode_room": "663134", "status": "terjadwal", "...": "..." },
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

### DELETE /api/sesi/:id

Menghapus sesi beserta peserta, papan sawah, dan jawabannya. Sesi yang `berlangsung` tidak bisa dihapus (409).

---

## Pairing Smartboard

Alur: smartboard menampilkan kode (contoh `K7Q-29D`) → guru mengetik kode itu di web → smartboard yang terus menanyakan status mendapat token.

### POST /api/auth/pairing

Dipanggil **web guru**. Menghubungkan smartboard dengan akun guru. Kode yang sama dipakai lagi → data smartboard lama diperbarui.

Body:
```json
{ "kode_pairing": "K7Q-29D", "nama": "Smartboard Ruang XI IPA 2" }
```

Berhasil (201):
```json
{
  "data": { "id": 2, "guru_id": 1, "nama": "Smartboard Ruang XI IPA 2", "kode_pairing": "K7Q-29D",
            "terakhir_aktif": "2026-12-10 19:20:00", "guru_nama": "Rizki Pratama, M.Pd." },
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
    "smartboard": { "id": 2, "nama": "Smartboard Ruang XI IPA 2", "kode_pairing": "K7Q-29D" },
    "guru": { "id": 1, "nama": "Rizki Pratama, M.Pd." }
  },
  "pesan": "Smartboard terhubung"
}
```

Belum dihubungkan (404):
```json
{ "data": null, "pesan": "Kode belum dihubungkan oleh guru" }
```

Token berlaku 12 jam, berisi `{ smartboard_id, guru_id, peran: "smartboard" }`.

---

## Riwayat perubahan

| Tanggal | Endpoint | Perubahan |
| --- | --- | --- |
| 2026-12-10 | `/api/kelas`, `/api/siswa` | Endpoint kelas & siswa dibuat |
| 2026-12-10 | `/api/sesi`, `/api/auth/pairing` | Endpoint sesi game & pairing smartboard dibuat |
| 2026-12-10 | semua | Waktu dikirim sebagai teks `YYYY-MM-DD HH:mm:ss` (`dateStrings` di `db.js`) |

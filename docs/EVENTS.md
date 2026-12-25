# Event Realtime DOLAN (Socket.io)

Kontrak event realtime antara **Server API** (`api/src/realtime/`), **Smartboard** (`/arena/*`), dan **HP siswa** (aplikasi mobile resmi, atau halaman uji web `/main/*`). Nama event sama persis dengan bab 8 dokumen dosen; daftar konstanta ada di [api/src/realtime/events.js](../api/src/realtime/events.js) dan salinannya di [web/src/services/socket.js](../web/src/services/socket.js).

## Koneksi

- Alamat: sama dengan API, mis. `http://localhost:3000` atau `http://<IP laptop>:3000` (Socket.io memakai port yang sama dengan Express).
- Token dikirim saat handshake:

```js
import { io } from 'socket.io-client';
const socket = io('http://192.168.1.13:3000', { auth: { token } });
```

| Token | Peran di socket | Dari |
| --- | --- | --- |
| Token guru (`peran: "guru"`) | host | `POST /api/auth/login` |
| Token smartboard (`peran: "smartboard"`) | host | `GET /api/auth/pairing/:kode` |
| Token siswa (`peran: "siswa"`) | pemain | `POST /api/mobile/masuk` |

Token kosong / salah / kedaluwarsa → koneksi **ditolak** (`connect_error` dengan pesan `"Token tidak valid, silakan login ulang"`).

## Balasan (acknowledgement)

Semua event dari klien ke server bisa memakai callback balasan. Bentuknya selalu:

```js
const r = await socket.timeout(8000).emitWithAck('answer:submit', { soalId: 1, opsiId: 2 });
// berhasil: { ok: true, data: ... }
// ditolak:  { ok: false, pesan: "Kamu sudah menjawab soal ini" }
```

## State di server

Satu room per `kode_room`. State permainan disimpan di memori server (`Map kode_room → state`): data sesi, daftar soal **beserta kunci (hanya di server)**, pemain, nomor soal aktif, waktu mulai soal, jawaban masuk, poin, dan papan sawah. Jika server API di-restart, permainan yang sedang berjalan kembali ke lobi (sesi tetap `berlangsung`, petak sawah yang sudah direbut tetap tersimpan di database).

## Ringkasan event

| Event | Arah | Isi data |
| --- | --- | --- |
| `room:join` | HP / smartboard → server | `{ kodeRoom }` → balasan: state terakhir (snapshot) |
| `room:player-joined` | server → smartboard | `{ siswa_id, nama, tim, poin, tereliminasi, online, kapten }` |
| `game:start` | smartboard → server | `{ sesiId }` |
| `question:show` | server → semua | `{ soalId, nomor, total, teks, tipe, opsi: [{ id, huruf, teks }], durasiDetik, sisaMs, bloom, kesulitan, revival }` — **tanpa kunci** |
| `answer:submit` | HP → server | `{ soalId, opsiId }` atau `{ soalId, isian }` |
| `answer:count` | server → smartboard | `{ sudah, total }` |
| `answer:reveal` | smartboard → server | `{ soalId }` (juga otomatis saat waktu habis) |
| `answer:reveal` | server → smartboard | `{ soalId, kunci, distribusi, jumlahMenjawab, jumlahBenar, total, pembahasan, timTercepat }` |
| `answer:result` | server → HP masing-masing | `{ soalId, menjawab, benar, poin, totalPoin, kunci, kunciTeks, pembahasan, waktuMs, tereliminasi }` |
| `leaderboard:update` | server → semua | `{ pemain: [{ siswa_id, nama, tim, poin, tereliminasi }] (10 besar), tim: [{ tim, poin }] }` |
| `sawah:pick` | HP kapten (atau smartboard setelah 15 dtk) → server | `{ baris, kolom }` |
| `sawah:update` | server → semua | `{ petak, timGiliran, kaptenId, sisaKaptenMs, dipilih? }` |
| `question:next` | smartboard → server | `{}` |
| `game:end` | server → semua | `{ juara, skorAkhir, tersimpan, pesan }` |

Field tambahan di luar daftar dosen (`soalId`, `sisaMs`, `bloom`, `kesulitan`, `revival`, `kaptenId`, …) ditambahkan karena dibutuhkan layar; field wajib dari dosen tidak diubah namanya.

## Alur permainan

```
HP & smartboard ── room:join ──▶ server            (lobi: room:player-joined → smartboard)
smartboard ── game:start ──▶ server ── question:show ──▶ semua
HP ── answer:submit ──▶ server ── answer:count ──▶ smartboard
smartboard ── answer:reveal ──▶ server              (atau otomatis saat waktu habis)
            server ── answer:reveal ──▶ smartboard (kunci + sebaran pilihan)
            server ── answer:result ──▶ tiap HP
            server ── leaderboard:update ──▶ semua
  [Rebut Sawah] server ── sawah:update (timGiliran) ──▶ semua
                HP kapten ── sawah:pick ──▶ server ── sawah:update ──▶ semua
smartboard ── question:next ──▶ server ── question:show … (ulang)
soal terakhir / papan penuh: question:next ──▶ server ── game:end ──▶ semua
```

---

## Detail event

### `room:join` — HP / smartboard → server

```json
{ "kodeRoom": "744813" }
```

Aturan:
- **Siswa** ditolak kalau sesi bukan milik kelas siswa (`"Sesi ini bukan untuk kelasmu"`) atau sesi belum `berlangsung` (`"Sesi belum dimulai guru"` / `"Sesi sudah selesai"`). Kalau diterima, siswa dicatat di `peserta_sesi` (tanpa baris dobel) dan smartboard menerima `room:player-joined`.
- **Host** (guru/smartboard) ditolak kalau sesi bukan milik guru tersebut.
- Siswa yang bergabung setelah soal dibuka baru bisa menjawab mulai soal berikutnya.

Balasan berisi **snapshot** state terakhir. Klien cukup mengirim `room:join` lagi setiap kali tersambung (`socket.on('connect', …)`) — dengan begitu smartboard atau HP yang refresh / putus koneksi langsung mendapat soal aktif, papan, dan skor terakhir.

Snapshot untuk smartboard:
```json
{
  "ok": true,
  "data": {
    "peran": "host",
    "sesi": { "id": 5, "nama": "Uji Realtime Speed Clash", "template": "speed_clash", "mode": "arena", "kode_room": "744813", "jumlah_soal": 4 },
    "fase": "reveal",
    "pemain": [{ "siswa_id": 1, "nama": "Rara Anggraini", "tim": "A", "poin": 995, "tereliminasi": false, "online": true, "kapten": true }],
    "soal": { "soalId": 1, "nomor": 1, "total": 4, "teks": "…", "tipe": "pg", "opsi": [ … ], "durasiDetik": 20, "sisaMs": 0, "revival": false },
    "jumlahJawab": { "sudah": 3, "total": 3 },
    "reveal": { "…": "sama dengan answer:reveal server → smartboard" },
    "leaderboard": { "pemain": [ … ], "tim": [ … ] },
    "sawah": null,
    "hasilAkhir": null,
    "alamatLan": ["192.168.1.13"]
  }
}
```

Snapshot untuk HP siswa berisi `peran: "siswa"`, `sesi`, `fase`, `soal`, `leaderboard`, `sawah`, `hasilAkhir`, ditambah `saya` (data pemain sendiri), `sudahJawab` (boolean), dan `hasil` (`answer:result` soal aktif bila sudah dibuka). Nilai `fase`: `lobi`, `soal`, `reveal`, `pilih_petak`, `menyimpan`, `selesai`.

### `room:player-joined` — server → smartboard

Dikirim saat siswa bergabung, tersambung lagi, atau seluruh koneksinya terputus (`online: false`). Smartboard memperbarui daftar lobi berdasarkan `siswa_id`.

```json
{ "siswa_id": 1, "nama": "Rara Anggraini", "tim": "A", "poin": 0, "tereliminasi": false, "online": true, "kapten": true }
```

### `game:start` — smartboard → server

```json
{ "sesiId": 5 }
```
Ditolak kalau dikirim siswa, `sesiId` tidak cocok, atau permainan sudah dimulai. Server langsung mengirim `question:show` soal pertama.

### `question:show` — server → semua

```json
{
  "soalId": 1,
  "nomor": 1,
  "total": 4,
  "teks": "Suku ke-5 barisan aritmetika 3, 7, 11, 15, ... adalah?",
  "tipe": "pg",
  "opsi": [
    { "id": 1, "huruf": "A", "teks": "15" },
    { "id": 2, "huruf": "B", "teks": "19" },
    { "id": 3, "huruf": "C", "teks": "23" },
    { "id": 4, "huruf": "D", "teks": "27" }
  ],
  "durasiDetik": 20,
  "sisaMs": 20000,
  "bloom": "C2",
  "kesulitan": "mudah",
  "revival": false
}
```
> **Aturan:** `is_kunci` dan `pembahasan` **tidak pernah** dikirim di event ini. Soal `isian` mengirim `opsi: []`. `sisaMs` = sisa waktu (berguna bagi klien yang bergabung/refresh di tengah soal).
>
> Mode `arena` Speed Clash: siswa yang salah / tidak menjawab tereliminasi; pada soal ke-3, 6, 9, … `revival: true` dan semua siswa aktif lagi.

### `answer:submit` — HP → server

```json
{ "soalId": 1, "opsiId": 2 }
```
```json
{ "soalId": 3, "isian": "3" }
```
Aturan:
- **Waktu jawab dihitung server** = selisih saat jawaban diterima dengan saat `question:show` dikirim (bukan dari HP), maksimal `durasiDetik`. Jawaban yang datang lebih dari 1 detik setelah waktu habis ditolak.
- Satu jawaban per soal per siswa (`"Kamu sudah menjawab soal ini"`).
- Siswa tereliminasi tidak bisa menjawab sampai revival.
- Opsional `yakin`: `"ragu" | "cukup" | "yakin"` (default `cukup`).

Balasan: `{ "ok": true, "data": { "diterima": true } }`. Benar/salah **tidak** dibocorkan sebelum jawaban dibuka.

### `answer:count` — server → smartboard

```json
{ "sudah": 2, "total": 3 }
```
`total` = jumlah siswa yang boleh menjawab soal ini (tidak tereliminasi saat soal dibuka).

### `answer:reveal` — smartboard → server

```json
{ "soalId": 1 }
```
Server juga membuka jawaban otomatis saat waktu soal habis.

### `answer:reveal` — server → smartboard

```json
{
  "soalId": 1,
  "tipe": "pg",
  "kunci": { "opsiId": 2, "huruf": "B", "teks": "19" },
  "distribusi": [
    { "opsiId": 1, "jumlah": 1 },
    { "opsiId": 2, "jumlah": 2 },
    { "opsiId": 3, "jumlah": 0 },
    { "opsiId": 4, "jumlah": 0 }
  ],
  "jumlahMenjawab": 3,
  "jumlahBenar": 2,
  "total": 3,
  "pembahasan": "a = 3, b = 4. U5 = 3 + (5 - 1) x 4 = 19",
  "timTercepat": "A"
}
```

### `answer:result` — server → HP masing-masing

Dikirim ke setiap siswa yang ikut soal itu (juga yang tidak menjawab, dengan `menjawab: false`).

```json
{
  "soalId": 1,
  "menjawab": true,
  "benar": true,
  "poin": 987,
  "totalPoin": 987,
  "kunci": "B",
  "kunciTeks": "B. 19",
  "pembahasan": "a = 3, b = 4. U5 = 3 + (5 - 1) x 4 = 19",
  "waktuMs": 525,
  "tereliminasi": false
}
```
`kunci` berisi huruf (pg/bs) atau teks jawaban (isian), sama seperti endpoint latihan.

Poin dihitung server dengan `hitungPoin` di [sesi.model.js](../api/src/models/sesi.model.js):
- Speed Clash: benar → `500 + round(500 × (1 − waktuMs / (durasiDetik × 1000)))`, salah → 0. Contoh: benar dalam 525 ms dari 20 detik → `500 + round(500 × 0,97375) = 987`.
- Rebut Sawah: benar → 100, salah → 0.

### `leaderboard:update` — server → semua

```json
{
  "pemain": [
    { "siswa_id": 1, "nama": "Rara Anggraini", "tim": "A", "poin": 987, "tereliminasi": false },
    { "siswa_id": 2, "nama": "Bima Saputra", "tim": "B", "poin": 954, "tereliminasi": false }
  ],
  "tim": [
    { "tim": "A", "poin": 987 },
    { "tim": "B", "poin": 954 },
    { "tim": "C", "poin": 0 },
    { "tim": "D", "poin": 0 }
  ]
}
```
`pemain` = 10 besar. Pada Rebut Sawah, `tim[].poin` = jumlah nilai petak yang dimiliki dan ada tambahan `jumlahPetak`.

### `sawah:update` — server → semua (Rebut Sawah)

Dikirim setelah jawaban dibuka (tim tercepat yang benar mendapat giliran) dan setelah petak direbut.

```json
{
  "petak": [{ "id": 26, "sesi_id": 6, "baris": 1, "kolom": 1, "nilai": 200, "tim_pemilik": null }],
  "timGiliran": "A",
  "kaptenId": 1,
  "sisaKaptenMs": 15000
}
```
Setelah petak direbut: `timGiliran: null` dan ada `dipilih: { "baris": 1, "kolom": 1, "tim": "A", "oleh": "kapten" }` (`oleh`: `kapten` / `guru`).

- **Tim giliran** = tim dari siswa yang menjawab benar paling cepat pada soal itu. Kalau tidak ada yang benar atau papan sudah penuh, tidak ada giliran.
- **Kapten tim** = anggota tim yang paling awal bergabung ke room dan masih tersambung (pindah ke anggota berikutnya kalau kapten keluar).

### `sawah:pick` — HP kapten → server

```json
{ "baris": 3, "kolom": 3 }
```
Aturan: hanya kapten tim giliran; petak harus kosong. Smartboard (guru) boleh mengirim event yang sama **setelah 15 detik** kalau kapten belum memilih. Petak disimpan ke tabel `petak_sawah`.

### `question:next` — smartboard → server

```json
{}
```
Lanjut ke soal berikutnya. Pada soal terakhir (atau papan sawah sudah penuh) server mengakhiri permainan dan mengirim `game:end`. Ditolak saat tim giliran belum memilih petak.

### `game:end` — server → semua

Server menyimpan semua jawaban & poin dengan fungsi yang sama seperti `POST /api/sesi/:id/hasil` (`simpanHasilSesi`), lalu mengubah status sesi menjadi `selesai`.

```json
{
  "juara": {
    "tim": { "tim": "A", "poin": 3955 },
    "pemain": [
      { "peringkat": 1, "siswa_id": 1, "nama": "Rara Anggraini", "tim": "A", "poin": 3955 },
      { "peringkat": 2, "siswa_id": 2, "nama": "Bima Saputra", "tim": "B", "poin": 3843 },
      { "peringkat": 3, "siswa_id": 3, "nama": "Citra Lestari", "tim": "C", "poin": 0 }
    ]
  },
  "skorAkhir": {
    "pemain": [ "…semua pemain, urut poin…" ],
    "tim": [{ "tim": "A", "poin": 3955 }, { "tim": "B", "poin": 3843 }, { "tim": "C", "poin": 0 }, { "tim": "D", "poin": 0 }]
  },
  "tersimpan": true,
  "pesan": "Hasil tersimpan ke server"
}
```
Kalau penyimpanan gagal, `tersimpan: false`; smartboard dapat mengirim `question:next` lagi untuk mencoba menyimpan ulang. State room yang selesai disimpan 30 menit agar klien yang refresh masih melihat peringkat akhir.

---

## Mode demo smartboard

Tombol **Mode demo** di lobi smartboard menjalankan permainan tanpa HP: jawaban siswa disimulasikan oleh [useSimulasiJawaban.js](../web/src/hooks/useSimulasiJawaban.js) lewat [useArenaDemo.js](../web/src/hooks/useArenaDemo.js), dan hasil disimpan lewat `POST /api/sesi/:id/hasil`. Label di bar atas berubah menjadi **"MODE DEMO — jawaban siswa disimulasikan"** (mode realtime: **"LIVE — jawaban dari HP siswa"**).

## Kode terkait

| Bagian | File |
| --- | --- |
| Pemasangan server, autentikasi handshake | [api/src/realtime/index.js](../api/src/realtime/index.js) |
| Nama event | [api/src/realtime/events.js](../api/src/realtime/events.js) |
| State room & snapshot | [api/src/realtime/state.js](../api/src/realtime/state.js) |
| Alur permainan, poin, simpan hasil | [api/src/realtime/permainan.js](../api/src/realtime/permainan.js) |
| Handler per event | [api/src/realtime/handlers/](../api/src/realtime/handlers/) |
| Koneksi web | [web/src/services/socket.js](../web/src/services/socket.js) |
| Smartboard | [web/src/hooks/useArena.js](../web/src/hooks/useArena.js) |
| HP siswa (halaman uji) | [web/src/hooks/usePemainArena.js](../web/src/hooks/usePemainArena.js) |

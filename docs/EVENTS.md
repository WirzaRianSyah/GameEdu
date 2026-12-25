# Event Realtime DOLAN (Socket.io)

Dokumen ini mendefinisikan daftar event realtime untuk komunikasi antara **Server API**, **Smartboard (`/arena/*`)**, dan **Aplikasi HP Siswa**.

> **Status Saat Ini (Mode Demo):** Server Socket.io dan aplikasi HP siswa belum diaktifkan. Saat ini layar smartboard menjalankan **Mode Demo** di mana jawaban siswa disimulasikan melalui [useSimulasiJawaban.js](../web/src/hooks/useSimulasiJawaban.js). Seluruh nama event di bawah dipertahankan agar perpindahan ke Socket.io dapat dilakukan langsung dengan mengganti hook simulasi tersebut.

---

## Ringkasan Daftar Event

| Event | Arah | Keterangan |
| --- | --- | --- |
| `room:join` | HP Siswa / Smartboard → Server | Bergabung ke room permainan memakai `kode_room`. |
| `room:player-joined` | Server → Room | Memberitahu lobi smartboard bahwa ada siswa baru bergabung. |
| `game:start` | Smartboard → Server → Room | Guru memulai sesi dari lobi. |
| `question:show` | Server → Room | Menampilkan soal aktif ke smartboard & HP siswa **tanpa kunci jawaban**. |
| `answer:submit` | HP Siswa → Server | Siswa mengirim pilihan (`opsi_id` / `isian`), `waktu_ms`, dan keyakinan (`yakin`). |
| `answer:count` | Server → Smartboard | Memperbarui penghitung `"x / y sudah menjawab"` secara realtime. |
| `answer:reveal` | Smartboard / Server → Room | Membuka jawaban benar, distribusi pemilih opsi, dan pembahasan. |
| `answer:result` | Server → HP Siswa | Mengirim hasil benar/salah, poin yang didapat, dan status eliminasi ke tiap siswa. |
| `leaderboard:update` | Server → Room | Memperbarui peringkat 5 besar siswa dan total poin per tim. |
| `sawah:pick` | Tim / Smartboard → Server | Memilih petak kosong pada papan 5×5 (**Rebut Sawah**). |
| `sawah:update` | Server → Room | Menyiarkan perubahan `tim_pemilik` petak sawah dan skor terbaru tiap tim. |
| `question:next` | Smartboard → Server → Room | Melanjutkan ke soal/giliran berikutnya (termasuk info *revival* setiap 3 soal di mode `arena`). |
| `game:end` | Server → Room | Mengakhiri permainan, menampilkan podium juara, dan menyimpan hasil ke database. |

---

## Detail Payload (Contoh)

### `room:join` (Client → Server)
```json
{ "kode_room": "482913", "siswa_id": 1, "peran": "siswa" }
```

### `room:player-joined` (Server → Room)
```json
{ "siswa_id": 1, "nama": "Rara Anggraini", "tim": "A", "total_pemain": 10 }
```

### `game:start` (Smartboard → Server → Room)
```json
{ "sesi_id": 1, "kode_room": "482913", "template": "speed_clash", "mode": "arena" }
```

### `question:show` (Server → Room)
```json
{
  "nomor": 1,
  "total": 4,
  "soal_id": 1,
  "tipe": "pg",
  "bloom": "C2",
  "kesulitan": "mudah",
  "durasi_detik": 20,
  "teks": "Suku ke-5 barisan aritmetika 3, 7, 11, 15, ... adalah?",
  "opsi": [
    { "id": 1, "huruf": "A", "teks": "15" },
    { "id": 2, "huruf": "B", "teks": "19" },
    { "id": 3, "huruf": "C", "teks": "23" },
    { "id": 4, "huruf": "D", "teks": "27" }
  ],
  "revival": false
}
```
> **Aturan:** Field `is_kunci` tidak boleh dikirim sebelum event `answer:reveal`.

### `answer:submit` (HP Siswa → Server)
```json
{
  "sesi_id": 1,
  "soal_id": 1,
  "opsi_id": 2,
  "isian": null,
  "waktu_ms": 4200,
  "yakin": "yakin"
}
```

### `answer:count` (Server → Smartboard)
```json
{ "soal_id": 1, "terjawab": 6, "total_aktif": 10 }
```

### `answer:reveal` (Server → Room)
```json
{
  "soal_id": 1,
  "opsi_kunci_id": 2,
  "isian_kunci": null,
  "distribusi": [
    { "opsi_id": 1, "jumlah": 1 },
    { "opsi_id": 2, "jumlah": 7 },
    { "opsi_id": 3, "jumlah": 1 },
    { "opsi_id": 4, "jumlah": 1 }
  ],
  "pembahasan": "a = 3, b = 4. U5 = 3 + (5 - 1) x 4 = 19"
}
```

### `answer:result` (Server → HP Siswa)
```json
{
  "soal_id": 1,
  "benar": true,
  "poin_didapat": 895,
  "total_poin": 895,
  "tereliminasi": false
}
```

### `leaderboard:update` (Server → Room)
```json
{
  "top5": [
    { "siswa_id": 2, "nama": "Bima Saputra", "tim": "B", "poin": 910, "tereliminasi": false }
  ],
  "tim": [
    { "tim": "A", "poin": 1820 },
    { "tim": "B", "poin": 2150 },
    { "tim": "C", "poin": 1410 },
    { "tim": "D", "poin": 980 }
  ]
}
```

### `sawah:pick` (Smartboard / Tim → Server)
```json
{ "sesi_id": 2, "petak_id": 13, "tim_pemilik": "A" }
```

### `sawah:update` (Server → Room)
```json
{
  "petak": { "id": 13, "baris": 3, "kolom": 3, "nilai": 500, "tim_pemilik": "A" },
  "skor_tim": [
    { "tim": "A", "nilai": 500, "jumlah_petak": 1 }
  ]
}
```

### `question:next` (Smartboard → Server → Room)
```json
{ "sesi_id": 1, "nomor_berikutnya": 2 }
```

### `game:end` (Server → Room)
```json
{
  "sesi_id": 1,
  "podium": [
    { "peringkat": 1, "siswa_id": 2, "nama": "Bima Saputra", "tim": "B", "poin": 2950 }
  ],
  "klasemen_tim": [
    { "tim": "B", "nilai": 6720 }
  ]
}
```

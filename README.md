# DOLAN — Digital Olah Logika Ajar Nusantara

Platform game edukasi interaktif (Web Guru, Smartboard 16:9, dan Mobile) untuk pembelajaran di kelas.
Final Project Pemrograman Web II — Universitas Nurul Huda.

## Fitur Utama
- **Web Guru (`/guru/*`):** autentikasi JWT, Beranda statistik, Bank Soal (CRUD kuis & soal `pg`/`bs`/`isian`, filter Bloom/tipe/kesulitan), Manajemen Sesi Game (`Speed Clash` & `Rebut Sawah`, duplikat, jadwal), Kelas & Siswa (CRUD, bagi tim acak, impor CSV, salin kode gabung), Laporan (akurasi per level Bloom, indikasi miskonsepsi, peringkat peserta dengan KKM, sebaran nilai, klasemen tim, petak sawah, unduh CSV & cetak), serta Pengaturan profil, password, preferensi lokal, dan pairing smartboard.
- **Smartboard (`/arena/*`):** layar penuh rasio 16:9 berlatar gelap, kontras tinggi, teks besar (minimal 24px), dukungan layar penuh (`F`) dan navigasi keyboard (`Spasi`), pairing kode `XXX-XXX` (atau pakai akun guru di browser yang sama), **Speed Clash** (lobi, soal, buka jawaban + bar pemilih + pembahasan, eliminasi & revival tiap 3 soal di mode arena, podium), dan **Rebut Sawah** (papan 5×5, kapten tim tercepat memilih petak dari HP, guru boleh memilih setelah 15 detik).
- **Permainan realtime (Socket.io):** lobi menampilkan siswa yang benar-benar bergabung + kode room + QR code halaman siswa. Soal dikirim ke HP tanpa kunci, waktu jawab & poin dihitung server, hasil disimpan otomatis saat permainan selesai. Smartboard/HP yang refresh langsung mendapat state terakhir. Daftar event: [docs/EVENTS.md](docs/EVENTS.md).
- **Halaman uji siswa (`/main/*`):** tampilan HP lewat browser untuk menguji permainan sebelum aplikasi mobile resmi jadi — masuk (kode kelas + NIS), beranda (tim, XP & level, sesi berlangsung), menjawab di room, latihan mandiri (dengan tingkat keyakinan), dan peringkat. *Versi uji web — aplikasi resmi dibuat tim Pemrograman Mobile.*

> **Mode demo:** tombol **Mode demo** di lobi smartboard tetap tersedia untuk presentasi tanpa HP — jawaban siswa disimulasikan di [useSimulasiJawaban.js](web/src/hooks/useSimulasiJawaban.js). Label di bar atas selalu menunjukkan mode yang aktif: **"LIVE — jawaban dari HP siswa"** atau **"MODE DEMO — jawaban siswa disimulasikan"**.

## Teknologi
- **Backend (`api/`):** Node.js (ESM), Express 4, Socket.io 4, MySQL 8 (`mysql2`), JWT (`jsonwebtoken`), `bcryptjs`
- **Frontend (`web/`):** React 19, Vite 8, React Router 7, Tailwind CSS 4, `socket.io-client`, `qrcode.react`

## Cara Menjalankan

1. **Database (Laragon / MySQL 8)**
   - Nyalakan MySQL di Laragon (default: user `root` tanpa password).
   - Impor skema dan data awal:
   ```powershell
   # Windows PowerShell (sesuaikan path mysql.exe Laragon jika berbeda)
   cmd /c "mysql -u root < api\database\schema.sql"
   cmd /c "mysql -u root dolan < api\database\seed.sql"
   ```

2. **API Backend (terminal 1, port 3000)**
   ```powershell
   cd api
   npm install
   copy .env.example .env
   # Isi JWT_SECRET di api/.env dengan teks acak panjang (DB_USER=root, DB_PASS kosong, DB_NAME=dolan)
   npm run dev
   ```
   Cek kesehatan server: `http://localhost:3000/api/health`
   Saat server menyala, terminal juga menampilkan alamat IP Wi-Fi/LAN laptop (misal `Dari HP: API http://192.168.1.13:3000/api | halaman siswa http://192.168.1.13:5173/main`) untuk pengujian dari HP siswa. Socket.io berjalan di port yang sama (3000).

   **Membuka Port 3000 di Windows Defender Firewall (Jaringan Private):**
   1. Buka **Windows Defender Firewall with Advanced Security** (`wf.msc`).
   2. Pilih **Inbound Rules → New Rule… → Port → TCP → Specific local ports: `3000`**.
   3. Pilih **Allow the connection**, centang **Private** (hapus centang Public jika tidak diperlukan), lalu beri nama aturan `DOLAN API 3000`.
   4. Atau jalankan PowerShell (Run as Administrator):
      ```powershell
      New-NetFirewallRule -DisplayName "DOLAN API 3000" -Direction Inbound -Protocol TCP -LocalPort 3000 -Action Allow -Profile Private
      ```

3. **Web Guru & Smartboard (terminal 2, port 5173)**
   ```powershell
   cd web
   npm install
   copy .env.example .env
   # Pastikan VITE_API_URL=http://localhost:3000
   npm run dev
   ```
   Akses: `http://localhost:5173`

4. **Uji permainan realtime dari HP (Wi-Fi yang sama)**
   - Vite sudah dijalankan dengan host terbuka (`server.host = true` di `web/vite.config.js`), jadi terminal `npm run dev` menampilkan alamat `Network: http://<IP laptop>:5173/`.
   - Isi `web/.env` dengan IP Wi-Fi laptop lalu jalankan ulang `npm run dev`:
     ```
     VITE_API_URL=http://192.168.1.13:3000
     ```
     (Kalau `VITE_API_URL` dikosongkan, web otomatis memakai `http://<alamat yang dibuka>:3000`.) IP laptop terlihat di terminal API (`Dari HP: …`) atau lewat `ipconfig` (bagian *Wireless LAN adapter Wi-Fi*).
   - Buka juga port **5173** di firewall (Private), sama seperti port 3000:
     ```powershell
     New-NetFirewallRule -DisplayName "DOLAN Web 5173" -Direction Inbound -Protocol TCP -LocalPort 5173 -Action Allow -Profile Private
     ```
   - Smartboard: buka sesi dari `/arena/beranda` → lobi menampilkan kode room dan QR code `http://<IP laptop>:5173/main`. Kalau IP di QR salah (mis. adapter VirtualBox/VMware), isi `IP_LAN=192.168.1.13` di `api/.env`.
   - HP siswa: scan QR → masuk dengan kode kelas + NIS (contoh `KLS-7Q2` / `20261001`) → **Gabung**. Untuk uji di satu laptop, pakai jendela incognito / profil browser berbeda per siswa agar token terpisah.

## Akun Login Contoh (Seed)

**Guru** (`/login`):

| Email | Password |
| --- | --- |
| `guru@dolan.sch.id` | `password123` |

**Siswa** (`/main` atau `POST /api/mobile/masuk`) — masuk dengan kode kelas + NIS:

| Kelas | Kode kelas | NIS | Contoh siswa |
| --- | --- | --- | --- |
| XI IPA 2 | `KLS-7Q2` | `20261001` – `20261010` | `20261001` Rara Anggraini (Komering), `20261002` Bima Saputra (Ogan), `20261003` Citra Lestari (Lematang), `20261004` Dimas Pratama (Musi) |
| XI IPA 3 | `KLS-8M4` | `20261011` – `20261020` | `20261011` Karina Putri (Komering) |

Sesi contoh di seed: kode room `482913` (Speed Clash, terjadwal, kelas XI IPA 2) dan `739204` (sudah selesai, untuk contoh Laporan).

## Mode Realtime vs Mode Demo

| | Realtime (default) | Mode demo |
| --- | --- | --- |
| Label di bar atas smartboard | **LIVE — jawaban dari HP siswa** | **MODE DEMO — jawaban siswa disimulasikan** |
| Pemain di lobi | Siswa yang benar-benar bergabung dari HP (`/main` atau aplikasi mobile) | Semua siswa kelas (simulasi) |
| Jawaban | Dikirim HP lewat Socket.io; waktu & poin dihitung server | Disimulasikan di browser ([useSimulasiJawaban.js](web/src/hooks/useSimulasiJawaban.js)) |
| Rebut Sawah | Kapten tim tercepat memilih petak di HP; guru boleh memilih setelah 15 detik | Guru memilih petak di smartboard |
| Simpan hasil | Otomatis oleh server saat `game:end` | `POST /api/sesi/:id/hasil` dari smartboard |

Cara memakai: guru membuka `/arena/beranda` → **Mainkan** (status sesi menjadi `berlangsung`). Di lobi, pilih tombol **📱 Realtime (HP siswa)** atau **🎭 Mode demo**, lalu **Mulai permainan** (atau `Spasi`). Mode hanya bisa diganti di lobi. Kedua mode menyimpan hasil ke database sehingga muncul di **Laporan**.

## Daftar Rute Web
| Rute | Halaman | Keterangan |
| --- | --- | --- |
| `/login` | Login Guru | Autentikasi JWT guru |
| `/guru` | Redirect | Otomatis ke `/guru/dashboard` |
| `/guru/dashboard` | Beranda | Statistik, sesi aktif, sebaran Bloom, XP tertinggi |
| `/guru/soal` | Bank Soal | Daftar kuis & soal, filter Bloom/tipe/kesulitan |
| `/guru/soal/tambah` | Tambah Soal | Form tambah soal `pg`/`bs`/`isian` (`?kuis=ID`) |
| `/guru/soal/:id/edit` | Edit Soal | Form edit soal |
| `/guru/sesi` | Sesi Game | Tab status, mulai/duplikat/edit/hapus sesi |
| `/guru/sesi/buat` | Buat / Edit Sesi | Pilih kelas, kuis siap, template, mode, jadwal (`?edit=ID` / `?kuis=ID`) |
| `/guru/kelas` | Kelas & Siswa | CRUD kelas/siswa, kode gabung, bagi tim acak, impor CSV |
| `/guru/laporan` | Laporan | Rekap kelas, Bloom, miskonsepsi, detail sesi (`?sesi=ID`) |
| `/guru/pengaturan` | Pengaturan | Profil, ganti password, preferensi lokal, pairing smartboard |
| `/arena` | Login Pairing Smartboard | Kode pairing `XXX-XXX` / pakai akun guru |
| `/arena/beranda` | Beranda Smartboard | Pilih sesi berlangsung atau terjadwal |
| `/arena/speed/:kodeRoom` | Speed Clash | Smartboard Speed Clash realtime (atau mode demo) |
| `/arena/sawah/:kodeRoom` | Rebut Sawah | Smartboard papan 5×5 realtime (atau mode demo) |
| `/main` | Masuk Siswa (uji) | Kode kelas + NIS → `tokenSiswa` |
| `/main/beranda` | Beranda Siswa (uji) | Tim, XP & level, sesi berlangsung, kode room manual |
| `/main/room/:kodeRoom` | Room Siswa (uji) | Menjawab soal realtime, hasil, papan pilih petak kapten, peringkat akhir |
| `/main/latihan` | Latihan (uji) | Daftar kuis latihan mandiri |
| `/main/latihan/:kuisId` | Kerjakan Latihan (uji) | Soal satu per satu + tingkat yakin + pembahasan + hasil per Bloom |
| `/main/peringkat` | Peringkat (uji) | Peringkat siswa & tim (minggu ini / semua) |

## Cara Menghubungkan Smartboard
1. Buka `http://localhost:5173/arena` di layar/tab smartboard — kode pairing acak format `XXX-XXX` akan tampil.
2. Pada web guru, buka menu **Pengaturan → Hubungkan smartboard**, masukkan kode tersebut beserta nama smartboard, lalu klik **Hubungkan**.
3. Layar smartboard (yang memeriksa `GET /api/auth/pairing/:kode` setiap 3 detik) otomatis menerima token smartboard (`tokenArena`) dan berpindah ke `/arena/beranda`.
4. *Jalan pintas di browser yang sama:* jika guru sudah login di browser yang sama, klik tombol **"Pakai akun guru di browser ini"** pada halaman `/arena`.

## Warna Tim Resmi
| Tim | Nama | Latar | Teks |
| --- | --- | --- | --- |
| A | Komering | `#A5B4FC` | `#1E1B4B` |
| B | Ogan | `#FDBA74` | `#431407` |
| C | Lematang | `#5EEAD4` | `#042F2E` |
| D | Musi | `#F9A8D4` | `#500724` |

## Dokumentasi
- [docs/API.md](docs/API.md) — Daftar lengkap endpoint REST API, format respons, contoh body, dan autentikasi.
- [docs/EVENTS.md](docs/EVENTS.md) — Kontrak event realtime Socket.io untuk integrasi aplikasi HP siswa.
- [docs/dolan.postman_collection.json](docs/dolan.postman_collection.json) — Koleksi Postman semua endpoint REST (impor ke Postman, isi variabel `baseUrl`).

## Anggota Kelompok
| Nama | NIM | Peran |
| --- | --- | --- |
| Wirza Riansyah | 2455202075 | Ketua |
| Iqbal Maulana | 2455202033 | Anggota |
| Ibnu Nurhakim | 2455202086 | Anggota |
| Ares Setiawan | 2455202011 | Anggota |

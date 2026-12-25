# DOLAN — Digital Olah Logika Ajar Nusantara

Platform game edukasi interaktif (Web Guru, Smartboard 16:9, dan Mobile) untuk pembelajaran di kelas.
Final Project Pemrograman Web II — Universitas Nurul Huda.

## Fitur Utama
- **Web Guru (`/guru/*`):** autentikasi JWT, Beranda statistik, Bank Soal (CRUD kuis & soal `pg`/`bs`/`isian`, filter Bloom/tipe/kesulitan), Manajemen Sesi Game (`Speed Clash` & `Rebut Sawah`, duplikat, jadwal), Kelas & Siswa (CRUD, bagi tim acak, impor CSV, salin kode gabung), Laporan (akurasi per level Bloom, indikasi miskonsepsi, peringkat peserta dengan KKM, sebaran nilai, klasemen tim, petak sawah, unduh CSV & cetak), serta Pengaturan profil, password, preferensi lokal, dan pairing smartboard.
- **Smartboard (`/arena/*`):** layar penuh rasio 16:9 berlatar gelap, kontras tinggi, teks besar (minimal 24px), dukungan layar penuh (`F`) dan navigasi keyboard (`Spasi`), pairing kode `XXX-XXX` (atau pakai akun guru di browser yang sama), **Speed Clash** (lobi, soal, buka jawaban + bar pemilih + pembahasan, eliminasi & revival tiap 3 soal di mode arena, podium), dan **Rebut Sawah** (papan 5×5 interaktif dengan persistensi API saat refresh).

> **Catatan Mode Demo:** Karena aplikasi HP siswa dan server Socket.io belum digabungkan, layar smartboard saat ini berjalan dalam **Mode Demo** — jawaban siswa disimulasikan secara deterministik di [useSimulasiJawaban.js](web/src/hooks/useSimulasiJawaban.js) dan label `"Mode demo — jawaban siswa disimulasikan"` selalu ditampilkan di bagian atas panggung.

## Teknologi
- **Backend (`api/`):** Node.js (ESM), Express 4, MySQL 8 (`mysql2`), JWT (`jsonwebtoken`), `bcryptjs`
- **Frontend (`web/`):** React 19, Vite 8, React Router 7, Tailwind CSS 4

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
   Saat server menyala, terminal juga menampilkan alamat IP Wi-Fi/LAN laptop (misal `Dari HP: http://192.168.1.10:3000/api`) untuk pengujian dari HP siswa.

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

## Akun Login Contoh (Seed)
| Email | Password |
| --- | --- |
| `guru@dolan.sch.id` | `password123` |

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
| `/arena/speed/:kodeRoom` | Speed Clash | Smartboard Mode Demo Speed Clash |
| `/arena/sawah/:kodeRoom` | Rebut Sawah | Smartboard Mode Demo papan 5×5 |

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

## Anggota Kelompok
| Nama | NIM | Peran |
| --- | --- | --- |
| Wirza Riansyah | 2455202075 | Ketua |
| Iqbal Maulana | 2455202033 | Anggota |
| Ibnu Nurhakim | 2455202086 | Anggota |
| Ares Setiawan | 2455202011 | Anggota |

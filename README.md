 s# GameEdu

Platform game edukasi (Web, Smartboard, dan Mobile) untuk pembelajaran interaktif.
Final Project Pemrograman Web II — Universitas Nurul Huda.

## Milestone 1: Tampilan Web Guru
- Dashboard guru (statistik, mode game, soal terbaru, notifikasi)
- Bank soal (cari & filter level)
- Form tambah soal (pilihan ganda / benar-salah / isian, dengan validasi)
- Form buat sesi game (kode join otomatis)
- Responsif (menu geser di HP) dan aksesibel (label, fokus keyboard, aria)

## Teknologi
React + Vite, React Router, Tailwind CSS

## Cara menjalankan
```Shell
# 1. Database
mysql -u root -p < api/database/schema.sql
mysql -u root -p dolan < api/database/seed.sql

# 2. API (terminal 1)
cd api && cp .env.example .env && npm install && npm run dev
#    → http://localhost:3000

# 3. Web guru + smartboard (terminal 2)
cd web && cp .env.example .env && npm install && npm run dev
#    → http://localhost:5173/guru   dan   http://localhost:5173/arena

```

## Struktur folder
```
src/
├── components/
│   ├── ui/          # Button, Card, Badge, FormField (komponen umum)
│   ├── layout/      # Sidebar, Topbar
│   ├── dashboard/   # HeroBanner, StatCard, GameModeCard, NotificationList
│   └── soal/        # SoalTable
├── layouts/         # GuruLayout (sidebar + konten)
├── pages/guru/      # Dashboard, BankSoal, TambahSoal, BuatSesi, Placeholder
├── data/            # data dummy
└── App.jsx          # routing
```

## Anggota Kelompok
|     Nama       |   NIM     |  Peran  |
|----------------|-----------|---------|
| Wirza Riansyah |2455202075 |  Ketua  |
| Iqbal Maulana  |2455202033 | Anggota |
| Ibnu Nurhakim  |2455202086 | Anggota |
| Ares Setiawan  |2455202011 | Anggota |
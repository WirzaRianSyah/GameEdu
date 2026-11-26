# GameEdu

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
```bash
npm install
npm run dev
```
Buka http://localhost:5173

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
| Nama | NIM | Peran |
|------|-----|-------|
| ... | ... | Ketua |
| ... | ... | Anggota |
| ... | ... | Anggota |
| ... | ... | Anggota |

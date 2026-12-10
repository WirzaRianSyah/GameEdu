SET NAMES utf8mb4;
USE dolan;

-- 1 Guru (password contoh: hash placeholder, ganti dengan hash bcrypt asli di backend)
INSERT INTO guru (nama, email, password_hash, mapel, sekolah) VALUES
('Rizki Pratama, M.Pd.', 'guru@dolan.sch.id', '$2b$10$examplehashfordevonly1234567890', 'Matematika', 'SMAN 1 OKU Timur');

-- 2 Kelas
INSERT INTO kelas (guru_id, nama, tahun_ajaran, kode_gabung) VALUES
(1, 'XI IPA 2', '2026/2027', 'KLS-7Q2'),
(1, 'XI IPA 3', '2026/2027', 'KLS-8M4');

-- 20 Siswa (10 di XI IPA 2, 10 di XI IPA 3)
INSERT INTO siswa (kelas_id, nama, nis, tim_default) VALUES
(1, 'Rara Anggraini', '20261001', 'A'),
(1, 'Bima Saputra', '20261002', 'B'),
(1, 'Citra Lestari', '20261003', 'C'),
(1, 'Dimas Pratama', '20261004', 'D'),
(1, 'Eka Wulandari', '20261005', 'A'),
(1, 'Fajar Nugroho', '20261006', 'B'),
(1, 'Gita Permata', '20261007', 'C'),
(1, 'Hadi Santoso', '20261008', 'D'),
(1, 'Indah Kusuma', '20261009', 'A'),
(1, 'Joko Widodo', '20261010', 'B'),
(2, 'Karina Putri', '20261011', 'A'),
(2, 'Lutfi Hakim', '20261012', 'B'),
(2, 'Maya Sari', '20261013', 'C'),
(2, 'Naufal Zaki', '20261014', 'D'),
(2, 'Olivia Rahma', '20261015', 'A'),
(2, 'Putra Mahendra', '20261016', 'B'),
(2, 'Qori Amalia', '20261017', 'C'),
(2, 'Rian Hidayat', '20261018', 'D'),
(2, 'Salsa Nabilla', '20261019', 'A'),
(2, 'Taufik Rahman', '20261020', 'B');

-- 3 Kuis
INSERT INTO kuis (guru_id, judul, mapel, bab, kelas_sasaran, status) VALUES
(1, 'Bab 3 · Barisan dan Deret', 'Matematika', 'Bab 3 · Barisan dan deret', 'XI', 'siap'),
(1, 'Bab 2 · Fungsi', 'Matematika', 'Bab 2 · Fungsi', 'XI', 'siap'),
(1, 'Bab 1 · Eksponen dan Logaritma', 'Matematika', 'Bab 1 · Eksponen dan logaritma', 'X', 'draf');

-- Soal pada Kuis 1
INSERT INTO soal (kuis_id, tipe, teks, bloom, kesulitan, durasi_detik, pembahasan) VALUES
(1, 'pg', 'Suku ke-5 barisan aritmetika 3, 7, 11, 15, ... adalah?', 'C2', 'mudah', 20, 'a = 3, b = 4. U5 = 3 + (5 - 1) x 4 = 19'),
(1, 'pg', 'Jumlah 10 suku pertama deret 2 + 4 + 6 + ... adalah?', 'C3', 'sedang', 30, 'S10 = 10/2 x (2(2) + 9(2)) = 5 x 22 = 110'),
(1, 'isian', 'Rasio barisan geometri 5, 15, 45, ... adalah?', 'C1', 'mudah', 15, 'r = 15 / 5 = 3'),
(1, 'isian', 'Tabungan naik Rp5.000 per minggu dari Rp20.000. Kapan mencapai Rp100.000?', 'C4', 'sulit', 45, 'Un = 20.000 + (n - 1) x 5.000 = 100.000 -> n = 17');

-- Opsi untuk Soal 1 & Soal 2
INSERT INTO opsi (soal_id, huruf, teks, is_kunci) VALUES
(1, 'A', '15', FALSE),
(1, 'B', '19', TRUE),
(1, 'C', '23', FALSE),
(1, 'D', '27', FALSE),
(2, 'A', '100', FALSE),
(2, 'B', '110', TRUE),
(2, 'C', '120', FALSE),
(2, 'D', '90', FALSE);

-- 1 Sesi contoh & Smartboard
INSERT INTO sesi (guru_id, kuis_id, kelas_id, nama, template, mode, kode_room, status) VALUES
(1, 1, 1, 'Speed Clash Barisan XI IPA 2', 'speed_clash', 'arena', '482913', 'terjadwal');

INSERT INTO smartboard (guru_id, nama, kode_pairing, terakhir_aktif) VALUES
(1, 'Smartboard Ruang XI IPA 2', 'K7Q-29D', NOW());
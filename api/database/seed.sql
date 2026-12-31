SET NAMES utf8mb4;
USE dolan;

-- 1 Guru (login guru@dolan.sch.id / password123)
INSERT INTO guru (nama, email, password_hash, mapel, sekolah) VALUES
('Rizki Pratama, M.Pd.', 'guru@dolan.sch.id', '$2a$10$UPA81hrsMkahWLhtFIoGBedTFOwnBWU7NP/lSkCrB5SqTeXIVKe2u', 'Matematika', 'SMAN 1 OKU Timur');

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

-- Soal pada Kuis 1 (ID 1-4)
INSERT INTO soal (kuis_id, tipe, teks, bloom, kesulitan, durasi_detik, pembahasan) VALUES
(1, 'pg', 'Suku ke-5 barisan aritmetika 3, 7, 11, 15, ... adalah?', 'C2', 'mudah', 20, 'a = 3, b = 4. U5 = 3 + (5 - 1) x 4 = 19'),
(1, 'pg', 'Jumlah 10 suku pertama deret 2 + 4 + 6 + ... adalah?', 'C3', 'sedang', 30, 'S10 = 10/2 x (2(2) + 9(2)) = 5 x 22 = 110'),
(1, 'isian', 'Rasio barisan geometri 5, 15, 45, ... adalah?', 'C1', 'mudah', 15, 'r = 15 / 5 = 3'),
(1, 'isian', 'Tabungan naik Rp5.000 per minggu dari Rp20.000. Kapan mencapai Rp100.000?', 'C4', 'sulit', 45, 'Un = 20.000 + (n - 1) x 5.000 = 100.000 -> n = 17');

-- Opsi untuk Soal 1-4 (termasuk jawaban benar soal isian sebagai opsi A)
INSERT INTO opsi (soal_id, huruf, teks, is_kunci) VALUES
(1, 'A', '15', FALSE),
(1, 'B', '19', TRUE),
(1, 'C', '23', FALSE),
(1, 'D', '27', FALSE),
(2, 'A', '100', FALSE),
(2, 'B', '110', TRUE),
(2, 'C', '120', FALSE),
(2, 'D', '90', FALSE),
(3, 'A', '3', TRUE),
(4, 'A', '17', TRUE);

-- Soal pada Kuis 2 (ID 5-8, campuran pg, bs, dan C1-C4)
INSERT INTO soal (kuis_id, tipe, teks, bloom, kesulitan, durasi_detik, pembahasan) VALUES
(2, 'pg', 'Diketahui fungsi f(x) = 2x + 3. Nilai f(4) adalah?', 'C1', 'mudah', 20, 'f(4) = 2(4) + 3 = 8 + 3 = 11'),
(2, 'bs', 'Setiap fungsi pasti merupakan relasi, tetapi tidak semua relasi merupakan fungsi.', 'C2', 'mudah', 15, 'Fungsi adalah relasi khusus yang memasangkan setiap anggota domain tepat satu ke kodomain.'),
(2, 'pg', 'Jika f(x) = x - 2 dan g(x) = 3x + 1, maka nilai (g o f)(5) adalah?', 'C3', 'sedang', 30, 'f(5) = 5 - 2 = 3, lalu g(3) = 3(3) + 1 = 10'),
(2, 'bs', 'Fungsi kuadrat f(x) = x^2 - 4x + 5 memiliki nilai minimum 2.', 'C4', 'sulit', 25, 'Sumbu simetri x = 2, sehingga nilai minimum f(2) = 2^2 - 4(2) + 5 = 1, bukan 2.');

-- Opsi untuk Soal 5-8
INSERT INTO opsi (soal_id, huruf, teks, is_kunci) VALUES
(5, 'A', '9', FALSE),
(5, 'B', '11', TRUE),
(5, 'C', '13', FALSE),
(5, 'D', '14', FALSE),
(6, 'A', 'Benar', TRUE),
(6, 'B', 'Salah', FALSE),
(7, 'A', '8', FALSE),
(7, 'B', '10', TRUE),
(7, 'C', '14', FALSE),
(7, 'D', '16', FALSE),
(8, 'A', 'Benar', FALSE),
(8, 'B', 'Salah', TRUE);

-- 2 Sesi (1 terjadwal, 1 selesai untuk kelas 1 + kuis 1) & 1 Smartboard
INSERT INTO sesi (guru_id, kuis_id, kelas_id, nama, template, mode, kode_room, status, jadwal, mulai_at, selesai_at) VALUES
(1, 1, 1, 'Speed Clash Barisan XI IPA 2', 'speed_clash', 'arena', '482913', 'terjadwal', '2026-12-22 08:00:00', NULL, NULL),
(1, 1, 1, 'Arena Barisan & Deret XI IPA 2', 'speed_clash', 'arena', '739204', 'selesai', '2026-12-08 08:00:00', '2026-12-08 08:05:00', '2026-12-08 08:25:00');

-- Jawaban deterministik untuk Sesi 2 (siswa kelas 1 x soal kuis 1)
-- Ambang per soal: soal 1 = 80%, soal 2 = 60%, soal 3 = 70%, soal 4 = 40%
INSERT INTO jawaban (siswa_id, soal_id, opsi_id, sesi_id, latihan_id, isian, benar, waktu_ms, yakin, created_at)
SELECT sw.id,
       so.id,
       CASE
         WHEN ((sw.id * 7 + so.id * 3) % 10) < (CASE so.id WHEN 1 THEN 8 WHEN 2 THEN 6 WHEN 3 THEN 7 ELSE 4 END)
           THEN (SELECT o.id FROM opsi o WHERE o.soal_id = so.id AND o.is_kunci = TRUE LIMIT 1)
         ELSE (SELECT o.id FROM opsi o WHERE o.soal_id = so.id AND o.is_kunci = FALSE ORDER BY o.id ASC LIMIT 1)
       END,
       2,
       NULL,
       CASE
         WHEN so.tipe = 'isian' THEN
           CASE
             WHEN ((sw.id * 7 + so.id * 3) % 10) < (CASE so.id WHEN 1 THEN 8 WHEN 2 THEN 6 WHEN 3 THEN 7 ELSE 4 END)
               THEN (SELECT o.teks FROM opsi o WHERE o.soal_id = so.id AND o.is_kunci = TRUE LIMIT 1)
             ELSE '0'
           END
         ELSE NULL
       END,
       ((sw.id * 7 + so.id * 3) % 10) < (CASE so.id WHEN 1 THEN 8 WHEN 2 THEN 6 WHEN 3 THEN 7 ELSE 4 END),
       3000 + ((sw.id * 11 + so.id * 5) % (so.durasi_detik * 600)),
       CASE (sw.id + so.id) % 3
         WHEN 0 THEN 'yakin'
         WHEN 1 THEN 'cukup'
         ELSE 'ragu'
       END,
       '2026-12-08 08:15:00'
FROM siswa sw
CROSS JOIN soal so
WHERE sw.kelas_id = 1 AND so.kuis_id = 1;

-- Peserta Sesi 2 beserta poin yang dihitung dengan rumus Speed Clash server
INSERT INTO peserta_sesi (sesi_id, siswa_id, tim, poin, tereliminasi)
SELECT 2,
       sw.id,
       sw.tim_default,
       COALESCE(SUM(
         CASE
           WHEN j.benar = 1 THEN 500 + ROUND(500 * GREATEST(0, 1 - j.waktu_ms / (so.durasi_detik * 1000)))
           ELSE 0
         END
       ), 0),
       FALSE
FROM siswa sw
LEFT JOIN jawaban j ON j.siswa_id = sw.id AND j.sesi_id = 2
LEFT JOIN soal so ON so.id = j.soal_id
WHERE sw.kelas_id = 1
GROUP BY sw.id, sw.tim_default;

INSERT INTO smartboard (guru_id, nama, kode_pairing, terakhir_aktif) VALUES
(1, 'Smartboard Ruang XI IPA 2', 'K7Q-29D', NOW());

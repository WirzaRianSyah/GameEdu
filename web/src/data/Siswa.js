import { kelasList } from "./kelas";

export const TIM = ["Ogan", "Lematang", "Musi", "Komering"];

const pool = [
  "Rara Anggraini|P", "Dimas Saputra|L", "Salsabila Putri|P", "Fajar Ramadhan|L", "Nadia Kusuma|P",
  "Bagas Pratama|L", "Aulia Rahma|P", "Rizky Maulana|L", "Putri Handayani|P", "Alvin Firmansyah|L",
  "Citra Lestari|P", "Galih Permana|L", "Mayang Sari|P", "Reza Pahlevi|L", "Dewi Anjani|P",
  "Farhan Hidayat|L", "Nabila Azzahra|P", "Yoga Prasetya|L", "Intan Permata|P", "Kevin Wijaya|L",
  "Anisa Fitri|P", "Raka Nugraha|L", "Syifa Amalia|P", "Bima Aditya|L", "Zahra Maharani|P",
  "Taufik Hidayah|L", "Lutfi Ramadani|L", "Qonita Safira|P", "Arief Setiawan|L", "Vina Oktaviani|P",
  "Hafiz Alfarizi|L", "Melati Kusumawati|P", "Daffa Ramadhan|L", "Keysha Amanda|P", "Rendi Saputra|L",
  "Tiara Anggun|P", "Naufal Akbar|L", "Selvi Marlina|P", "Ilham Kurniawan|L", "Gita Permatasari|P",
  "Andika Putra|L", "Wulan Sari|P", "Rafli Hakim|L", "Dinda Safitri|P", "Surya Dharma|L",
  "Elsa Meilani|P", "Yusuf Ibrahim|L", "Amelia Zahrani|P", "Hendra Gunawan|L", "Nurul Aini|P",
  "Dwi Cahyono|L", "Rahma Dani|P", "Aldi Pranata|L", "Febrina Lestari|P", "Gilang Mahendra|L",
  "Cindy Claudia|P", "Mario Saputra|L", "Laila Nurhaliza|P", "Satria Wibowo|L", "Ayu Ningrum|P",
];

const acak = (n) => {
  const x = Math.sin(n * 9301 + 49297) * 233280;
  return x - Math.floor(x);
};
const antara = (seed, min, max) => Math.floor(acak(seed) * (max - min + 1)) + min;
const aktivitas = ["Hari ini", "Kemarin", "2 hari lalu", "3 hari lalu", "Minggu lalu"];

const buat = (kelasId, nisAwal, jumlah, offset, benih) =>
  Array.from({ length: jumlah }, (_, i) => {
    const [nama, gender] = pool[(offset + i) % pool.length].split("|");
    const s = benih + i * 7;
    const belumLogin = i % 9 === 4;
    return {
      id: `${kelasId}-${i + 1}`,
      kelasId,
      nama,
      nis: String(nisAwal + i),
      gender,
      tim: TIM[(i + offset) % TIM.length],
      akun: belumLogin ? "Belum login" : "Aktif",
      xp: belumLogin ? 0 : antara(s, 150, 4200),
      nilai: belumLogin ? null : antara(s + 3, 55, 99),
      hadir: antara(s + 5, 78, 100),
      terakhir: belumLogin ? "Belum pernah" : aktivitas[antara(s + 9, 0, 4)],
    };
  });

const JUMLAH_PER_KELAS = 50;

export const siswaAwal = kelasList.flatMap((k, i) =>
  buat(k.id, 20261001 + i * 1000, JUMLAH_PER_KELAS, i * 10, 11 + i * 200)
);
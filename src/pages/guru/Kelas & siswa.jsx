import { useMemo, useState } from "react";
import { kelasList } from "../../data/kelas";
import { siswaAwal, TIM } from "../../data/Siswa";

const css = `
.ks { --p:#4f35f5; --p2:#6d57ff; --p-soft:#eef0ff; --ink:#1c2236; --muted:#6b7491; --line:#e8ebf4; --orange:#ff7a2f; --bg:#f6f7fc; color:var(--ink); font-family:inherit; }
.ks, .ks * { box-sizing:border-box; }
.ks h1, .ks h2, .ks h3, .ks h4, .ks p { margin:0; }
.ks small { color:var(--muted); font-size:12px; }
.ks button { font-family:inherit; }

.ks-top-head { display:flex; justify-content:space-between; align-items:flex-end; gap:12px; flex-wrap:wrap; margin-bottom:20px; }
.ks-title { font-size:28px; font-weight:800; letter-spacing:-.3px; }
.ks-title span { color:var(--orange); }
.ks-sub { color:var(--muted); margin-top:6px; font-size:14px; }

.ks-stats { display:grid; grid-template-columns:repeat(4,1fr); gap:14px; margin-bottom:20px; }
.ks-stat { background:#fff; border-radius:18px; padding:16px 18px; box-shadow:0 2px 12px rgba(40,50,90,.06); display:flex; align-items:center; gap:14px; }
.ks-stat-ic { width:48px; height:48px; border-radius:15px; display:grid; place-items:center; font-size:22px; }
.ks-stat:nth-child(1) .ks-stat-ic { background:#eef0ff; }
.ks-stat:nth-child(2) .ks-stat-ic { background:#ffeede; }
.ks-stat:nth-child(3) .ks-stat-ic { background:#dcf7ea; }
.ks-stat:nth-child(4) .ks-stat-ic { background:#fff3d4; }
.ks-stat b { font-size:24px; display:block; line-height:1.1; }

.ks-grid { display:grid; grid-template-columns:290px minmax(0,1fr); gap:20px; align-items:start; }
.ks-side, .ks-main { background:#fff; border-radius:22px; padding:18px; box-shadow:0 2px 12px rgba(40,50,90,.06); }
.ks-head { display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; }
.ks-head h3 { font-size:17px; }

/* ===== Tombol ===== */
.ks-btn { display:inline-flex; align-items:center; justify-content:center; gap:6px; border:1px solid var(--line); background:#fff; color:var(--ink); padding:9px 15px; border-radius:12px; font-weight:700; font-size:13px; cursor:pointer; transition:all .15s ease; white-space:nowrap; }
.ks-btn:hover { background:var(--p-soft); border-color:var(--p); color:var(--p); transform:translateY(-1px); }
.ks-btn:active { transform:translateY(0); }
.ks-btn:disabled { opacity:.4; cursor:not-allowed; transform:none; }
.ks-btn.primary { background:linear-gradient(135deg,var(--p),var(--p2)); color:#fff; border-color:transparent; box-shadow:0 6px 14px rgba(79,53,245,.28); }
.ks-btn.primary:hover { filter:brightness(1.08); color:#fff; box-shadow:0 8px 18px rgba(79,53,245,.34); }
.ks-btn.orange { background:#fff3ea; color:#d9540a; border-color:#ffd9bf; }
.ks-btn.orange:hover { background:#ffe6d3; border-color:var(--orange); color:#d9540a; }
.ks-btn.sm { padding:6px 11px; font-size:12px; border-radius:10px; }
.ks-btn.edit { background:var(--p-soft); color:var(--p); border-color:transparent; }
.ks-btn.edit:hover { background:var(--p); color:#fff; }
.ks-btn.del { background:#fff0f2; color:#e0384f; border-color:transparent; }
.ks-btn.del:hover { background:#e0384f; color:#fff; }

/* ===== Daftar kelas ===== */
.ks-kelas { border:2px solid transparent; background:var(--bg); border-radius:16px; padding:14px; margin-bottom:10px; cursor:pointer; transition:all .15s; }
.ks-kelas:hover { transform:translateY(-2px); box-shadow:0 6px 14px rgba(40,50,90,.08); }
.ks-kelas.on { background:var(--p-soft); border-color:var(--p); }
.ks-kelas-top { display:flex; justify-content:space-between; align-items:center; gap:8px; font-weight:800; }
.ks-kelas-top em { font-style:normal; font-size:12px; color:var(--p); background:#fff; padding:3px 10px; border-radius:99px; white-space:nowrap; }
.ks-kelas small { display:block; margin-top:5px; }
.ks-kode { font-family:ui-monospace,Consolas,monospace; font-weight:800; color:var(--ink); }
.ks-bar { height:6px; background:#e1e4f3; border-radius:9px; margin-top:10px; overflow:hidden; }
.ks-bar i { display:block; height:100%; background:linear-gradient(90deg,var(--p),var(--orange)); border-radius:9px; }

/* ===== Banner ===== */
.ks-banner { border-radius:20px; padding:22px; color:#fff; display:flex; justify-content:space-between; align-items:center; gap:16px; flex-wrap:wrap; margin-bottom:16px; }
.ks-banner h2 { font-size:26px; margin-bottom:4px; }
.ks-banner p { opacity:.95; margin-top:3px; font-size:14px; }
.ks-banner-sm { font-size:13px !important; opacity:.9 !important; }
.ks-mini { display:flex; gap:10px; flex-wrap:wrap; }
.ks-mini div { background:rgba(255,255,255,.2); border-radius:14px; padding:10px 14px; text-align:center; min-width:96px; }
.ks-mini b { display:block; font-size:20px; }
.ks-mini small { color:#fff; opacity:.92; }

.ks-two { display:grid; grid-template-columns:1fr 1fr; gap:14px; margin-bottom:18px; }
.ks-box { background:var(--bg); border-radius:18px; padding:14px 16px; }
.ks-box h4 { font-size:15px; margin-bottom:10px; }
.ks-top { display:flex; align-items:center; gap:10px; padding:6px 0; }
.ks-top div b { display:block; font-size:14px; }
.ks-medal { font-size:20px; }
.ks-tl { margin-bottom:10px; }
.ks-tl-top { display:flex; justify-content:space-between; font-size:13px; font-weight:700; margin-bottom:4px; }
.ks-tl-bar { height:8px; background:#e1e4f3; border-radius:9px; overflow:hidden; }
.ks-tl-bar i { display:block; height:100%; border-radius:9px; }
.ks-tl-bar.t-Ogan i { background:#ff9d3f; }
.ks-tl-bar.t-Lematang i { background:#2fc79a; }
.ks-tl-bar.t-Musi i { background:#ff5fae; }
.ks-tl-bar.t-Komering i { background:#6b72ff; }

/* ===== Toolbar ===== */
.ks-actions { display:flex; flex-wrap:wrap; gap:8px; margin-bottom:14px; }
.ks-filter { display:flex; flex-wrap:wrap; gap:8px; margin-bottom:10px; }
.ks-search { flex:1; min-width:200px; padding:10px 14px; border-radius:12px; border:1px solid var(--line); background:var(--bg); font-size:14px; outline:none; transition:.15s; }
.ks-search:focus { border-color:var(--p); background:#fff; box-shadow:0 0 0 3px rgba(79,53,245,.12); }
.ks-select { padding:10px 12px; border-radius:12px; border:1px solid var(--line); background:#fff; font-size:13px; font-weight:700; cursor:pointer; outline:none; }
.ks-select:focus { border-color:var(--p); }
.ks-chips { display:flex; flex-wrap:wrap; gap:8px; margin-bottom:14px; }
.ks-chip { border:1px solid var(--line); background:#fff; padding:7px 13px; border-radius:99px; font-size:12px; font-weight:700; cursor:pointer; color:var(--muted); transition:.15s; }
.ks-chip:hover { border-color:var(--p); color:var(--p); }
.ks-chip.on { background:var(--p); border-color:var(--p); color:#fff; }

/* ===== Tabel ===== */
.ks-scroll { overflow-x:auto; border:1px solid var(--line); border-radius:16px; }
.ks-table { width:100%; border-collapse:separate; border-spacing:0; min-width:900px; }
.ks-table thead th { position:sticky; top:0; background:#f1f3fb; text-align:left; font-size:11.5px; color:var(--muted); padding:12px 12px; text-transform:uppercase; letter-spacing:.06em; font-weight:800; border-bottom:1px solid var(--line); }
.ks-table tbody td { padding:12px; border-bottom:1px solid #f0f2f8; font-size:14px; vertical-align:middle; background:#fff; transition:background .12s; }
.ks-table tbody tr:nth-child(even) td { background:#fbfbfe; }
.ks-table tbody tr:hover td { background:#f2f1ff; }
.ks-table tbody tr:last-child td { border-bottom:none; }
.ks-no { color:var(--muted); font-weight:700; }
.ks-nama { display:flex; align-items:center; gap:11px; }
.ks-nama b { display:block; font-size:14px; }
.ks-av { width:38px; height:38px; border-radius:13px; color:#fff; display:grid; place-items:center; font-size:12px; font-weight:800; flex-shrink:0; }
.ks-nis { font-family:ui-monospace,Consolas,monospace; font-size:13px; color:var(--muted); }
.ks-tim { display:inline-block; padding:4px 12px; border-radius:99px; font-size:12px; font-weight:800; }
.t-Ogan { background:#ffe3c7; color:#b25a0b; }
.t-Lematang { background:#c9f5e6; color:#0b7a55; }
.t-Musi { background:#ffd6ec; color:#b01c6b; }
.t-Komering { background:#d9dcff; color:#3b3fc4; }
.ks-lv { min-width:120px; }
.ks-lv-b { display:inline-block; background:var(--p-soft); color:var(--p); font-weight:800; font-size:11px; padding:2px 9px; border-radius:8px; }
.ks-xpbar { height:5px; background:#e1e4f3; border-radius:9px; margin:6px 0 3px; overflow:hidden; }
.ks-xpbar i { display:block; height:100%; background:linear-gradient(90deg,var(--p),var(--orange)); }
.ks-nilai { display:inline-block; min-width:38px; text-align:center; font-weight:800; padding:4px 10px; border-radius:10px; font-size:13px; }
.n-tinggi { background:#d8f7e8; color:#0b7a55; }
.n-sedang { background:#fff1cf; color:#a36a00; }
.n-rendah { background:#ffdede; color:#c0283f; }
.ks-akun { display:inline-flex; align-items:center; gap:6px; font-size:12px; font-weight:800; padding:4px 11px; border-radius:99px; white-space:nowrap; }
.ks-akun::before { content:""; width:7px; height:7px; border-radius:50%; background:currentColor; }
.ks-akun.ok { background:#dcf7ea; color:#0f8a5b; }
.ks-akun.no { background:#fff3d4; color:#b87400; }
.ks-row-act { display:flex; gap:6px; justify-content:flex-end; }
.ks-empty { text-align:center; padding:36px; color:var(--muted); }

/* ===== Pagination ===== */
.ks-page { display:flex; justify-content:space-between; align-items:center; margin-top:16px; color:var(--muted); font-size:13px; flex-wrap:wrap; gap:10px; }
.ks-pager { display:flex; gap:6px; align-items:center; }
.ks-pg { min-width:34px; height:34px; border-radius:10px; border:1px solid var(--line); background:#fff; font-weight:700; font-size:13px; cursor:pointer; color:var(--ink); transition:.15s; padding:0 10px; }
.ks-pg:hover:not(:disabled) { border-color:var(--p); color:var(--p); background:var(--p-soft); }
.ks-pg.on { background:var(--p); border-color:var(--p); color:#fff; }
.ks-pg:disabled { opacity:.4; cursor:not-allowed; }

/* ===== Modal & toast ===== */
.ks-overlay { position:fixed; inset:0; background:rgba(20,24,50,.5); display:grid; place-items:center; z-index:50; padding:16px; }
.ks-modal { background:#fff; border-radius:22px; padding:24px; width:min(440px,100%); box-shadow:0 24px 60px rgba(20,24,50,.3); }
.ks-modal h3 { font-size:20px; margin-bottom:6px; }
.ks-modal label { display:block; font-size:13px; font-weight:700; margin:12px 0 5px; }
.ks-modal input, .ks-modal select { width:100%; padding:11px 13px; border-radius:12px; border:1px solid var(--line); font-size:14px; outline:none; background:#fff; font-family:inherit; }
.ks-modal input:focus, .ks-modal select:focus { border-color:var(--p); box-shadow:0 0 0 3px rgba(79,53,245,.12); }
.ks-modal-act { display:flex; justify-content:flex-end; gap:8px; margin-top:20px; }
.ks-toast { position:fixed; bottom:24px; right:24px; background:var(--ink); color:#fff; padding:13px 18px; border-radius:14px; z-index:60; font-size:14px; font-weight:600; box-shadow:0 10px 30px rgba(20,24,50,.3); }

@media (max-width:1100px) { .ks-grid { grid-template-columns:1fr; } .ks-stats { grid-template-columns:repeat(2,1fr); } .ks-two { grid-template-columns:1fr; } }
@media (max-width:520px) { .ks-title { font-size:23px; } .ks-mini div { min-width:80px; } }
`;

const PER_PAGE = 10;
const WARNA = ["#4f35f5", "#ff7a2f", "#16a06b", "#e0489a", "#2f8cff", "#8b5cf6"];
const IKON_TIM = { Ogan: "🌾", Lematang: "🌊", Musi: "🐟", Komering: "⛵" };
const MEDALI = ["🥇", "🥈", "🥉"];

const inisial = (n) => n.split(" ").map((x) => x[0]).slice(0, 2).join("").toUpperCase();
const warnaAv = (n) => WARNA[[...n].reduce((a, c) => a + c.charCodeAt(0), 0) % WARNA.length];
const level = (xp) => Math.floor(xp / 500) + 1;
const kelasNilai = (n) => (n >= 85 ? "tinggi" : n >= 70 ? "sedang" : "rendah");
const acakArr = (arr) => [...arr].sort(() => Math.random() - 0.5);

export default function KelasSiswa() {
  const [siswa, setSiswa] = useState(siswaAwal);
  const [kelasId, setKelasId] = useState(kelasList[0].id);
  const [q, setQ] = useState("");
  const [timF, setTimF] = useState("Semua");
  const [statusF, setStatusF] = useState("Semua");
  const [urut, setUrut] = useState("nama");
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState("");

  const kelas = kelasList.find((k) => k.id === kelasId);
  const info = (m) => {
    setToast(m);
    setTimeout(() => setToast(""), 2200);
  };

  const jumlah = useMemo(() => {
    const o = {};
    siswa.forEach((s) => (o[s.kelasId] = (o[s.kelasId] || 0) + 1));
    return o;
  }, [siswa]);

  const daftarKelas = useMemo(() => siswa.filter((s) => s.kelasId === kelasId), [siswa, kelasId]);

  const hasil = useMemo(() => {
    const f = daftarKelas.filter(
      (s) =>
        (timF === "Semua" || s.tim === timF) &&
        (statusF === "Semua" || s.akun === statusF) &&
        (s.nama.toLowerCase().includes(q.toLowerCase()) || s.nis.includes(q))
    );
    if (urut === "xp") return [...f].sort((a, b) => b.xp - a.xp);
    if (urut === "nilai") return [...f].sort((a, b) => (b.nilai ?? -1) - (a.nilai ?? -1));
    return [...f].sort((a, b) => a.nama.localeCompare(b.nama));
  }, [daftarKelas, q, timF, statusF, urut]);

  const totalPage = Math.max(1, Math.ceil(hasil.length / PER_PAGE));
  const hal = Math.min(page, totalPage);
  const tampil = hasil.slice((hal - 1) * PER_PAGE, hal * PER_PAGE);

  const nomorHalaman = [];
  for (let n = 1; n <= totalPage; n++) {
    if (n === 1 || n === totalPage || Math.abs(n - hal) <= 1) nomorHalaman.push(n);
    else if (nomorHalaman[nomorHalaman.length - 1] !== "…") nomorHalaman.push("…");
  }

  const bernilai = daftarKelas.filter((s) => s.nilai !== null);
  const rataNilai = bernilai.length ? Math.round(bernilai.reduce((a, s) => a + s.nilai, 0) / bernilai.length) : 0;
  const totalXp = daftarKelas.reduce((a, s) => a + s.xp, 0);
  const aktifKelas = daftarKelas.filter((s) => s.akun === "Aktif").length;
  const top3 = [...daftarKelas].sort((a, b) => b.xp - a.xp).slice(0, 3);

  const papanTim = TIM.map((t) => ({
    tim: t,
    xp: daftarKelas.filter((s) => s.tim === t).reduce((a, s) => a + s.xp, 0),
    anggota: daftarKelas.filter((s) => s.tim === t).length,
  }));
  const maxTim = Math.max(...papanTim.map((t) => t.xp), 1);

  const totalAktif = siswa.filter((s) => s.akun === "Aktif").length;
  const maxKelas = Math.max(...Object.values(jumlah), 1);

  const pilihKelas = (id) => {
    setKelasId(id);
    setPage(1);
    setQ("");
    setTimF("Semua");
    setStatusF("Semua");
  };

  const simpan = () => {
    if (!modal.nama.trim() || !modal.nis.trim()) return info("Nama dan NIS wajib diisi");
    if (modal.id) {
      setSiswa(siswa.map((s) => (s.id === modal.id ? { ...s, ...modal } : s)));
      info("Data siswa diperbarui ✅");
    } else {
      setSiswa([
        ...siswa,
        { ...modal, id: `${kelasId}-${Date.now()}`, kelasId, akun: "Belum login", xp: 0, nilai: null, hadir: 100, terakhir: "Belum pernah" },
      ]);
      info("Siswa baru ditambahkan 🎉");
    }
    setModal(null);
  };

  const hapus = (s) => {
    if (window.confirm(`Hapus ${s.nama} dari ${kelas.nama}?`)) {
      setSiswa(siswa.filter((x) => x.id !== s.id));
      info("Siswa dihapus");
    }
  };

  const bagiTim = () => {
    const peta = {};
    acakArr(daftarKelas).forEach((s, i) => (peta[s.id] = TIM[i % TIM.length]));
    setSiswa(siswa.map((s) => (peta[s.id] ? { ...s, tim: peta[s.id] } : s)));
    info("Tim dibagi acak 🎲");
  };

  return (
    <div className="ks">
      <style>{css}</style>

      <div className="ks-top-head">
        <div>
          <h1 className="ks-title">Kelas & <span>siswa</span></h1>
          <p className="ks-sub">Siswa bergabung ke kelas dengan kode kelas. Tim default dipakai otomatis di Rebut Sawah.</p>
        </div>
      </div>

      <div className="ks-stats">
        {[
          ["🏫", kelasList.length, "Total kelas"],
          ["👥", siswa.length, "Total siswa"],
          ["✅", totalAktif, "Akun aktif"],
          ["⏳", siswa.length - totalAktif, "Belum login"],
        ].map(([ic, n, l]) => (
          <div className="ks-stat" key={l}>
            <div className="ks-stat-ic">{ic}</div>
            <div><b>{n}</b><small>{l}</small></div>
          </div>
        ))}
      </div>

      <div className="ks-grid">
        <aside className="ks-side">
          <div className="ks-head">
            <h3>Kelas saya</h3>
            <button className="ks-btn primary sm" onClick={() => info("Fitur tambah kelas segera hadir")}>+ Kelas</button>
          </div>
          {kelasList.map((k) => (
            <div key={k.id} className={`ks-kelas ${k.id === kelasId ? "on" : ""}`} onClick={() => pilihKelas(k.id)}>
              <div className="ks-kelas-top">
                <span>{k.emoji} {k.nama}</span>
                <em>{jumlah[k.id] || 0} siswa</em>
              </div>
              <small>{k.mapel} · {k.wali}</small>
              <small>Kode bergabung: <span className="ks-kode">{k.kode}</span></small>
              <div className="ks-bar"><i style={{ width: `${((jumlah[k.id] || 0) / maxKelas) * 100}%` }} /></div>
            </div>
          ))}
        </aside>

        <section className="ks-main">
          <div className="ks-banner" style={{ background: `linear-gradient(120deg, ${kelas.warna[0]}, ${kelas.warna[1]})` }}>
            <div>
              <h2>{kelas.emoji} {kelas.nama}</h2>
              <p>{kelas.mapel} · {daftarKelas.length} siswa · kode <b>{kelas.kode}</b></p>
              <p className="ks-banner-sm">👩‍🏫 {kelas.wali} · 📍 {kelas.ruang} · 🗓️ {kelas.jadwal}</p>
            </div>
            <div className="ks-mini">
              <div><b>{rataNilai}</b><small>Rata-rata nilai</small></div>
              <div><b>{totalXp.toLocaleString("id-ID")}</b><small>Total XP</small></div>
              <div><b>{aktifKelas}/{daftarKelas.length}</b><small>Akun aktif</small></div>
            </div>
          </div>

          <div className="ks-two">
            <div className="ks-box">
              <h4>🏆 Bintang kelas</h4>
              {top3.map((s, i) => (
                <div className="ks-top" key={s.id}>
                  <span className="ks-medal">{MEDALI[i]}</span>
                  <span className="ks-av" style={{ background: warnaAv(s.nama) }}>{inisial(s.nama)}</span>
                  <div><b>{s.nama}</b><small>{s.xp.toLocaleString("id-ID")} XP · Lv {level(s.xp)}</small></div>
                </div>
              ))}
            </div>
            <div className="ks-box">
              <h4>⚔️ Papan skor tim</h4>
              {papanTim.map((t) => (
                <div className="ks-tl" key={t.tim}>
                  <div className="ks-tl-top">
                    <span>{IKON_TIM[t.tim]} {t.tim} <small>({t.anggota})</small></span>
                    <b>{t.xp.toLocaleString("id-ID")}</b>
                  </div>
                  <div className={`ks-tl-bar t-${t.tim}`}><i style={{ width: `${(t.xp / maxTim) * 100}%` }} /></div>
                </div>
              ))}
            </div>
          </div>

          <div className="ks-actions">
            <button className="ks-btn" onClick={() => info("Edit kelas segera hadir")}>✏️ Edit kelas</button>
            <button className="ks-btn" onClick={() => info("Impor CSV segera hadir")}>📥 Impor CSV</button>
            <button className="ks-btn orange" onClick={bagiTim}>🎲 Bagi tim acak</button>
            <button className="ks-btn primary" onClick={() => setModal({ nama: "", nis: "", gender: "L", tim: TIM[0] })}>＋ Tambah siswa</button>
          </div>

          <div className="ks-filter">
            <input className="ks-search" placeholder="🔍 Cari nama atau NIS..." value={q}
              onChange={(e) => { setQ(e.target.value); setPage(1); }} />
            <select className="ks-select" value={statusF} onChange={(e) => { setStatusF(e.target.value); setPage(1); }}>
              <option value="Semua">Semua status</option>
              <option value="Aktif">Aktif</option>
              <option value="Belum login">Belum login</option>
            </select>
            <select className="ks-select" value={urut} onChange={(e) => setUrut(e.target.value)}>
              <option value="nama">Urut: Nama A-Z</option>
              <option value="xp">Urut: XP tertinggi</option>
              <option value="nilai">Urut: Nilai tertinggi</option>
            </select>
          </div>
          <div className="ks-chips">
            {["Semua", ...TIM].map((t) => (
              <button key={t} className={`ks-chip ${timF === t ? "on" : ""}`} onClick={() => { setTimF(t); setPage(1); }}>
                {t === "Semua" ? "Semua tim" : `${IKON_TIM[t]} ${t}`}
              </button>
            ))}
          </div>

          <div className="ks-scroll">
            <table className="ks-table">
              <thead>
                <tr>
                  <th>No</th><th>Nama</th><th>NIS</th><th>Tim</th><th>Level / XP</th>
                  <th>Nilai</th><th>Hadir</th><th>Akun</th><th style={{ textAlign: "right" }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {tampil.map((s, i) => (
                  <tr key={s.id}>
                    <td className="ks-no">{(hal - 1) * PER_PAGE + i + 1}</td>
                    <td>
                      <div className="ks-nama">
                        <span className="ks-av" style={{ background: warnaAv(s.nama) }}>{inisial(s.nama)}</span>
                        <div><b>{s.nama}</b><small>{s.gender === "L" ? "Laki-laki" : "Perempuan"} · {s.terakhir}</small></div>
                      </div>
                    </td>
                    <td className="ks-nis">{s.nis}</td>
                    <td><span className={`ks-tim t-${s.tim}`}>{IKON_TIM[s.tim]} {s.tim}</span></td>
                    <td>
                      <div className="ks-lv">
                        <span className="ks-lv-b">Lv {level(s.xp)}</span>
                        <div className="ks-xpbar"><i style={{ width: `${((s.xp % 500) / 500) * 100}%` }} /></div>
                        <small>{s.xp.toLocaleString("id-ID")} XP</small>
                      </div>
                    </td>
                    <td>{s.nilai === null ? "–" : <span className={`ks-nilai n-${kelasNilai(s.nilai)}`}>{s.nilai}</span>}</td>
                    <td>{s.hadir}%</td>
                    <td><span className={`ks-akun ${s.akun === "Aktif" ? "ok" : "no"}`}>{s.akun}</span></td>
                    <td>
                      <div className="ks-row-act">
                        <button className="ks-btn sm edit" onClick={() => setModal({ ...s })}>✏️ Edit</button>
                        <button className="ks-btn sm del" onClick={() => hapus(s)}>🗑️ Hapus</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {tampil.length === 0 && <div className="ks-empty">Tidak ada siswa yang cocok 😕</div>}
          </div>

          <div className="ks-page">
            <span>Menampilkan {tampil.length} dari {hasil.length} siswa</span>
            <div className="ks-pager">
              <button className="ks-pg" disabled={hal === 1} onClick={() => setPage(hal - 1)}>‹</button>
              {nomorHalaman.map((n, i) =>
                n === "…" ? (
                  <span key={`d${i}`}>…</span>
                ) : (
                  <button key={n} className={`ks-pg ${n === hal ? "on" : ""}`} onClick={() => setPage(n)}>{n}</button>
                )
              )}
              <button className="ks-pg" disabled={hal === totalPage} onClick={() => setPage(hal + 1)}>›</button>
            </div>
          </div>
        </section>
      </div>

      {modal && (
        <div className="ks-overlay" onClick={() => setModal(null)}>
          <div className="ks-modal" onClick={(e) => e.stopPropagation()}>
            <h3>{modal.id ? "Edit siswa" : "Tambah siswa"}</h3>
            <small>Isi data siswa dengan lengkap</small>
            <label>Nama lengkap</label>
            <input value={modal.nama} onChange={(e) => setModal({ ...modal, nama: e.target.value })} />
            <label>NIS</label>
            <input value={modal.nis} onChange={(e) => setModal({ ...modal, nis: e.target.value })} />
            <label>Jenis kelamin</label>
            <select value={modal.gender} onChange={(e) => setModal({ ...modal, gender: e.target.value })}>
              <option value="L">Laki-laki</option>
              <option value="P">Perempuan</option>
            </select>
            <label>Tim default</label>
            <select value={modal.tim} onChange={(e) => setModal({ ...modal, tim: e.target.value })}>
              {TIM.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <div className="ks-modal-act">
              <button className="ks-btn" onClick={() => setModal(null)}>Batal</button>
              <button className="ks-btn primary" onClick={simpan}>Simpan</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="ks-toast">{toast}</div>}
    </div>
  );
}
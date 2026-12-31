import Badge from '../ui/Badge';
import { NAMA_TIPE_SOAL } from '../../theme/tokens';

// Tabel daftar soal. Di layar kecil bisa digeser ke samping.
export default function SoalTable({ soal = [], onHapus }) {
  if (soal.length === 0) {
    return <p className="text-sm text-slate-500 py-6 text-center">Belum ada soal. Yuk tambah soal pertama!</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm min-w-[520px]">
        <caption className="sr-only">Daftar soal</caption>
        <thead className="text-left text-slate-500">
          <tr>
            <th scope="col" className="py-2">Level</th>
            <th scope="col">Soal</th>
            <th scope="col">Tipe</th>
            {onHapus && <th scope="col"><span className="sr-only">Aksi</span></th>}
          </tr>
        </thead>
        <tbody>
          {soal.map((s) => (
            <tr key={s.id} className="border-t border-slate-200">
              <td className="py-2 pr-2">
                <Badge>{s.bloom || s.level || 'C2'}</Badge>
              </td>
              <td className="py-2 pr-2">{s.teks ?? s.pertanyaan}</td>
              <td className="py-2 pr-2 text-slate-500">{NAMA_TIPE_SOAL[s.tipe] || s.tipe || 'Pilihan ganda'}</td>
              {onHapus && (
                <td className="py-2 text-right">
                  <button
                    type="button"
                    onClick={() => onHapus(s.id)}
                    className="border border-red-200 text-red-600 rounded px-2 py-1 text-xs hover:bg-red-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                    aria-label={`Hapus soal: ${s.teks ?? s.pertanyaan}`}
                  >
                    Hapus
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

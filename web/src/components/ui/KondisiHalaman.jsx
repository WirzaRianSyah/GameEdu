import Card from './Card';
import Button from './Button';

// Menangani 3 keadaan standar halaman: memuat, gagal, dan kosong
export default function KondisiHalaman({
  memuat,
  error,
  kosong,
  pesanKosong = 'Belum ada data.',
  teksAksiKosong,
  onAksiKosong,
  toAksiKosong,
  onCobaLagi,
}) {
  if (memuat) {
    return (
      <Card>
        <div className="py-12 text-center text-sm text-slate-500" role="status">
          Memuat…
        </div>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <div className="py-10 text-center space-y-3" role="alert">
          <p className="text-sm text-rose-600 font-medium">{error}</p>
          {onCobaLagi && (
            <Button type="button" variant="outline" onClick={onCobaLagi}>
              Coba lagi
            </Button>
          )}
        </div>
      </Card>
    );
  }

  if (kosong) {
    return (
      <Card>
        <div className="py-10 text-center space-y-3">
          <p className="text-sm text-slate-500">{pesanKosong}</p>
          {teksAksiKosong && (toAksiKosong || onAksiKosong) && (
            <Button to={toAksiKosong} onClick={onAksiKosong}>
              {teksAksiKosong}
            </Button>
          )}
        </div>
      </Card>
    );
  }

  return null;
}

import { useEffect, useState } from 'react';

// Sisa detik menuju batasWaktu (timestamp ms). 0 kalau batasWaktu kosong / sudah lewat.
export function useHitungMundur(batasWaktu) {
  const [sekarang, setSekarang] = useState(() => Date.now());

  useEffect(() => {
    if (!batasWaktu) return undefined;
    const tik = () => setSekarang(Date.now());
    const awal = requestAnimationFrame(tik); // segarkan "sekarang" yang basi segera, jangan tunggu 250 ms
    const t = setInterval(tik, 250);
    return () => {
      cancelAnimationFrame(awal);
      clearInterval(t);
    };
  }, [batasWaktu]);

  if (!batasWaktu) return 0;
  return Math.max(0, Math.ceil((batasWaktu - sekarang) / 1000));
}

import SawahPlot from './SawahPlot';

// Papan 5x5 petak sawah untuk template Rebut Sawah
export default function SawahBoard({
  petakSawah = [],
  bisaDipilih = false,
  sedangSimpan = false,
  onPilihPetak,
}) {
  const terurut = [...petakSawah].sort((a, b) =>
    a.baris !== b.baris ? a.baris - b.baris : a.kolom - b.kolom
  );

  return (
    <div className="grid grid-cols-5 grid-rows-5 gap-2.5 w-full h-full">
      {terurut.map((p) => (
        <SawahPlot
          key={p.id}
          petak={p}
          bisaDipilih={bisaDipilih}
          sedangSimpan={sedangSimpan}
          onPilih={onPilihPetak}
        />
      ))}
    </div>
  );
}

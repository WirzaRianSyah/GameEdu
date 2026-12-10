const warnaLevel = {
  C1: 'bg-sky-100 text-sky-700',
  C2: 'bg-emerald-100 text-emerald-700',
  C3: 'bg-amber-100 text-amber-700',
  C4: 'bg-orange-100 text-orange-700',
  C5: 'bg-rose-100 text-rose-700',
  C6: 'bg-purple-100 text-purple-700',
}

export default function Badge({ children }) {
  return (
    <span className={`inline-block px-2 py-0.5 rounded text-xs font-semibold ${warnaLevel[String(children).slice(0, 2)] ?? 'bg-slate-100 text-slate-700'}`}>
      {children}
    </span>
  )
}

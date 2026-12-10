// Kotak putih dasar yang dipakai di hampir semua bagian tampilan
export default function Card({ title, action, children, className = '' }) {
  return (
    <section className={`bg-white rounded-2xl p-4 sm:p-5 shadow-sm ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-2 mb-3">
          {title && <h2 className="font-semibold text-slate-800">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

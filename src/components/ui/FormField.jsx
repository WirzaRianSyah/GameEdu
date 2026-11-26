// Pembungkus input form: label + input + pesan error.
// Label terhubung ke input lewat htmlFor/id supaya aksesibel untuk pembaca layar.
export default function FormField({ id, label, error, hint, children }) {
  return (
    <div className="text-sm">
      <label htmlFor={id} className="block font-medium text-slate-700 mb-1">{label}</label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1 text-xs text-red-600">{error}</p>
      )}
    </div>
  )
}

// Kelas Tailwind bersama untuk input, select, dan textarea
export const inputClass = (error) =>
  `w-full rounded-lg border p-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
    error ? 'border-red-500' : 'border-slate-300'
  }`

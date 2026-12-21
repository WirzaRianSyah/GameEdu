import { Link } from 'react-router-dom';

const gaya = {
  primary: 'bg-indigo-600 text-white hover:bg-indigo-700',
  secondary: 'bg-slate-900 text-white hover:bg-slate-800',
  outline: 'border border-slate-300 text-slate-700 hover:bg-slate-50',
  ghost: 'text-indigo-600 hover:underline',
  danger: 'bg-rose-600 text-white hover:bg-rose-700',
};

// Tombol serbaguna: jadi <Link> kalau diberi prop "to", selain itu <button>
export default function Button({ to, variant = 'primary', className = '', children, ...props }) {
  const kelas = `inline-flex items-center justify-center gap-1 rounded-lg px-4 py-2 text-sm font-semibold
    transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2
    disabled:opacity-50 disabled:cursor-not-allowed ${gaya[variant] || gaya.primary} ${className}`;

  if (to) {
    return <Link to={to} className={kelas} {...props}>{children}</Link>;
  }
  return <button className={kelas} {...props}>{children}</button>;
}

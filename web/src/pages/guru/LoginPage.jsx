import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import FormField, { inputClass } from '../../components/ui/FormField';
import Button from '../../components/ui/Button';

export default function LoginPage() {
  const { token, login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorForm, setErrorForm] = useState({});
  const [errorApi, setErrorApi] = useState('');
  const [memuat, setMemuat] = useState(false);

  if (token) {
    return <Navigate to="/guru/dashboard" replace />;
  }

  const submit = async (e) => {
    e.preventDefault();
    const err = {};
    if (!email.trim()) err.email = 'Email wajib diisi';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) err.email = 'Format email tidak valid';
    if (!password) err.password = 'Password wajib diisi';

    setErrorForm(err);
    setErrorApi('');
    if (Object.keys(err).length > 0) return;

    setMemuat(true);
    try {
      await login(email.trim(), password);
      navigate('/guru/dashboard', { replace: true });
    } catch (eApi) {
      setErrorApi(eApi.message || 'Gagal masuk');
    } finally {
      setMemuat(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-indigo-600 text-white grid place-items-center text-lg font-bold" aria-hidden="true">
            D
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Masuk ke DOLAN</h1>
            <p className="text-xs text-slate-500">Digital Olah Logika Ajar Nusantara · Portal Guru</p>
          </div>
        </div>

        {errorApi && (
          <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
            {errorApi}
          </div>
        )}

        <form onSubmit={submit} noValidate className="space-y-4">
          <FormField id="email" label="Email guru" error={errorForm.email}>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="guru@dolan.sch.id"
              className={inputClass(errorForm.email)}
            />
          </FormField>

          <FormField id="password" label="Password" error={errorForm.password}>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan password"
              className={inputClass(errorForm.password)}
            />
          </FormField>

          <Button type="submit" disabled={memuat} className="w-full py-2.5">
            {memuat ? 'Memasuki…' : 'Masuk'}
          </Button>
        </form>

        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600 space-y-1">
          <div className="font-semibold text-slate-700">Akun contoh (seed):</div>
          <div>
            Email: <code className="font-mono text-indigo-700">guru@dolan.sch.id</code> · Password:{' '}
            <code className="font-mono text-indigo-700">password123</code>
          </div>
        </div>
      </div>
    </div>
  );
}

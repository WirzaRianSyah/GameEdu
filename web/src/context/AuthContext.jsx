import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  ambilProfil,
  ambilToken,
  hapusSesiAuth,
  KUNCI_GURU,
  login as apiLogin,
  simpanSesiAuth,
} from '../services/api';

const AuthContext = createContext(null);

function bacaGuruAwal() {
  try {
    return JSON.parse(localStorage.getItem(KUNCI_GURU));
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(ambilToken);
  const [guru, setGuru] = useState(bacaGuruAwal);

  // Sinkronkan data guru dari API jika token sudah ada di localStorage
  useEffect(() => {
    if (!token) return;
    let aktif = true;
    ambilProfil()
      .then((profil) => {
        if (!aktif || !profil) return;
        setGuru(profil);
        simpanSesiAuth(token, profil);
      })
      .catch(() => {
        // Error 401 ditangani oleh api.js; error jaringan dibiarkan agar halaman bisa menampilkan retry
      });
    return () => {
      aktif = false;
    };
  }, [token]);

  const login = useCallback(async (email, password) => {
    const hasil = await apiLogin(email, password);
    simpanSesiAuth(hasil.token, hasil.guru);
    setToken(hasil.token);
    setGuru(hasil.guru);
    return hasil.guru;
  }, []);

  const logout = useCallback(() => {
    hapusSesiAuth();
    setToken('');
    setGuru(null);
  }, []);

  const perbaruiGuru = useCallback(
    (guruBaru) => {
      setGuru(guruBaru);
      if (token) simpanSesiAuth(token, guruBaru);
    },
    [token]
  );

  return (
    <AuthContext.Provider value={{ token, guru, login, logout, perbaruiGuru }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus dipakai di dalam <AuthProvider>');
  return ctx;
}

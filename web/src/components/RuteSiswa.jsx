import { Navigate } from 'react-router-dom';
import { ambilTokenSiswa } from '../services/api';

// Halaman /main/* selain form masuk wajib punya tokenSiswa
export default function RuteSiswa({ children }) {
  if (!ambilTokenSiswa()) return <Navigate to="/main" replace />;
  return children;
}

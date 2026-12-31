import { Navigate } from 'react-router-dom';
import { ambilTokenArena, ambilTokenGuru } from '../services/api';

// Mengizinkan akses arena jika ada tokenArena (smartboard) atau token guru yang login di browser
export default function RuteArena({ children }) {
  const punyaToken = Boolean(ambilTokenArena() || ambilTokenGuru());
  if (!punyaToken) {
    return <Navigate to="/arena" replace />;
  }
  return children;
}

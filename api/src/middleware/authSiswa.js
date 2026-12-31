import jwt from 'jsonwebtoken';

// Middleware autentikasi khusus aplikasi mobile siswa
export function authSiswa(req, res, next) {
  const header = req.headers.authorization || '';
  const cocok = /^Bearer\s+(.+)$/i.exec(header.trim());

  if (!cocok) {
    return res.status(401).json({ data: null, pesan: 'Silakan login dulu' });
  }

  const token = cocok[1].trim();
  if (!token) {
    return res.status(401).json({ data: null, pesan: 'Silakan login dulu' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);

    // Token guru atau smartboard ditolak (401)
    if (payload.peran !== 'siswa' || !payload.siswa_id || !payload.kelas_id) {
      return res.status(401).json({ data: null, pesan: 'Token tidak valid untuk akses siswa' });
    }

    req.siswa = {
      id: Number(payload.siswa_id),
      siswa_id: Number(payload.siswa_id),
      kelas_id: Number(payload.kelas_id),
      peran: 'siswa',
    };
    next();
  } catch {
    return res.status(401).json({ data: null, pesan: 'Sesi login habis, silakan login ulang' });
  }
}

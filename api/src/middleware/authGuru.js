import jwt from 'jsonwebtoken';

// Middleware autentikasi untuk token guru dan smartboard
export function authGuru(req, res, next) {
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

    // Tolak token siswa atau peran lain yang tidak berhak
    if (payload.peran === 'siswa') {
      return res.status(403).json({ data: null, pesan: 'Akses ditolak untuk peran siswa' });
    }

    if (payload.peran !== 'guru' && payload.peran !== 'smartboard') {
      return res.status(401).json({ data: null, pesan: 'Sesi login habis, silakan login ulang' });
    }

    const guruId = payload.peran === 'smartboard' ? Number(payload.guru_id) : Number(payload.id);
    if (!guruId) {
      return res.status(401).json({ data: null, pesan: 'Sesi login habis, silakan login ulang' });
    }

    req.guru = { id: guruId, peran: payload.peran };
    next();
  } catch {
    return res.status(401).json({ data: null, pesan: 'Sesi login habis, silakan login ulang' });
  }
}

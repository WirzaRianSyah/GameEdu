// Server Socket.io DOLAN. Dipasang ke http server di src/index.js.
import jwt from 'jsonwebtoken';
import { Server } from 'socket.io';
import daftarkanRoom from './handlers/room.handler.js';
import daftarkanGame from './handlers/game.handler.js';
import daftarkanJawaban from './handlers/answer.handler.js';
import daftarkanSawah from './handlers/sawah.handler.js';

// handshake auth.token: token guru/smartboard (host) atau token siswa (pemain)
function bacaToken(token) {
  if (!token) return null;
  let payload;
  try {
    payload = jwt.verify(String(token), process.env.JWT_SECRET);
  } catch {
    return null;
  }
  if (payload.peran === 'siswa' && payload.siswa_id && payload.kelas_id) {
    return { peran: 'siswa', siswaId: Number(payload.siswa_id), kelasId: Number(payload.kelas_id) };
  }
  if (payload.peran === 'guru' && payload.id) return { peran: 'host', guruId: Number(payload.id) };
  if (payload.peran === 'smartboard' && payload.guru_id) return { peran: 'host', guruId: Number(payload.guru_id) };
  return null;
}

export function pasangRealtime(httpServer, { corsOrigin = '*' } = {}) {
  const io = new Server(httpServer, {
    cors: { origin: corsOrigin },
  });

  // Token tidak valid -> koneksi ditolak (klien menerima connect_error)
  io.use((socket, next) => {
    const user = bacaToken(socket.handshake.auth?.token);
    if (!user) return next(new Error('Token tidak valid, silakan login ulang'));
    socket.data.user = user;
    socket.data.kodeRoom = null;
    next();
  });

  io.on('connection', (socket) => {
    daftarkanRoom(io, socket);
    daftarkanGame(io, socket);
    daftarkanJawaban(io, socket);
    daftarkanSawah(io, socket);
  });

  return io;
}

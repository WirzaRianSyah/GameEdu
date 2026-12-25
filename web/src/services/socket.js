// Satu-satunya tempat yang membuat koneksi Socket.io ke server DOLAN.
import { io } from 'socket.io-client';
import { API_BASE } from './api';

// Salinan api/src/realtime/events.js — nama event sama persis dengan bab 8 dokumen dosen
export const EVENTS = {
  ROOM_JOIN: 'room:join',
  ROOM_PLAYER_JOINED: 'room:player-joined',
  GAME_START: 'game:start',
  QUESTION_SHOW: 'question:show',
  ANSWER_SUBMIT: 'answer:submit',
  ANSWER_COUNT: 'answer:count',
  ANSWER_REVEAL: 'answer:reveal',
  ANSWER_RESULT: 'answer:result',
  LEADERBOARD_UPDATE: 'leaderboard:update',
  SAWAH_PICK: 'sawah:pick',
  SAWAH_UPDATE: 'sawah:update',
  QUESTION_NEXT: 'question:next',
  GAME_END: 'game:end',
};

// token: token smartboard/guru (host) atau tokenSiswa (pemain), dikirim lewat handshake auth.token
export function buatSocket(token) {
  return io(API_BASE, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
  });
}

// Kirim event dan tunggu balasan server { ok, data } / { ok: false, pesan }
export async function kirimEvent(socket, event, data = {}) {
  if (!socket?.connected) return { ok: false, pesan: 'Belum tersambung ke server realtime' };
  try {
    return await socket.timeout(8000).emitWithAck(event, data);
  } catch {
    return { ok: false, pesan: 'Server tidak membalas, periksa koneksi' };
  }
}

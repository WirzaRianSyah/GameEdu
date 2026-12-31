// Nama event Socket.io DOLAN — sama persis dengan bab 8 dokumen dosen & docs/EVENTS.md.
// Web memakai salinan daftar ini di web/src/services/socket.js; ubah keduanya bersamaan.
export const EVENTS = {
  ROOM_JOIN: 'room:join', // HP / smartboard -> server
  ROOM_PLAYER_JOINED: 'room:player-joined', // server -> smartboard
  GAME_START: 'game:start', // smartboard -> server
  QUESTION_SHOW: 'question:show', // server -> semua (tanpa kunci)
  ANSWER_SUBMIT: 'answer:submit', // HP -> server
  ANSWER_COUNT: 'answer:count', // server -> smartboard
  ANSWER_REVEAL: 'answer:reveal', // smartboard -> server, lalu server -> smartboard (kunci + sebaran)
  ANSWER_RESULT: 'answer:result', // server -> HP masing-masing
  LEADERBOARD_UPDATE: 'leaderboard:update', // server -> semua
  SAWAH_PICK: 'sawah:pick', // HP kapten (atau smartboard setelah 15 detik) -> server
  SAWAH_UPDATE: 'sawah:update', // server -> semua
  QUESTION_NEXT: 'question:next', // smartboard -> server
  GAME_END: 'game:end', // server -> semua
};

// Nama room Socket.io (bukan event)
export const roomSemua = (kodeRoom) => `room:${kodeRoom}`;
export const roomHost = (kodeRoom) => `host:${kodeRoom}`;
export const roomSiswa = (siswaId) => `siswa:${siswaId}`;

// ===== Server / transport =====
export const PROTOCOL_VERSION = 1;
export const WS_PATH = '/ws';
export const DEFAULT_PORT = 3100;

// Kode room
export const ROOM_CODE_LENGTH = 6;
export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // tanpa 0/O/1/I
export const ROOM_MAX_PLAYERS = 2;

// Time control (detik awal + increment)
export interface TimeControl {
  initial: number;   // detik
  increment: number; // detik per langkah
}

export const TIME_CONTROLS: Record<string, TimeControl> = {
  bullet_1_0: { initial: 60, increment: 0 },
  blitz_3_2:  { initial: 180, increment: 2 },
  blitz_5_0:  { initial: 300, increment: 0 },
  rapid_10_0: { initial: 600, increment: 0 },
  rapid_15_10:{ initial: 900, increment: 10 },
};

export const DEFAULT_TIME_CONTROL = 'blitz_5_0';

// Reconnect
export const RECONNECT_GRACE_MS = 30_000;   // tunggu 30 detik sebelum forfeit
export const PING_INTERVAL_MS  = 15_000;
export const PONG_TIMEOUT_MS   = 10_000;

// Limit
export const MAX_NICKNAME_LENGTH = 24;
export const MAX_CHAT_LENGTH = 200;
export const MAX_ROOMS = 500;

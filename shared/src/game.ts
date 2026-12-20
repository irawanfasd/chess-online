import type { TimeControl } from './constants.js';
export type Color = 'white' | 'black';

export interface Player {
  id: string;            // socket id / player id (server-generated)
  nickname: string;
  color: Color | null;   // null saat masih di lobby room (belum assign)
  connected: boolean;
  timeLeftMs: number;    // sisa waktu
}

export type GameStatus =
  | 'waiting'      // nunggu lawan
  | 'playing'      // sedang jalan
  | 'finished';    // selesai

export type GameResult =
  | { winner: Color; reason: 'checkmate' | 'resign' | 'timeout' | 'abandon' }
  | { winner: null; reason: 'draw' | 'stalemate' | 'threefold' | 'insufficient' | 'agreement' };

export interface MoveRecord {
  from: string;          // 'e2'
  to: string;            // 'e4'
  promotion?: 'q' | 'r' | 'b' | 'n';
  san: string;           // 'e4', 'Nf3', 'O-O', dll
  fen: string;           // FEN setelah langkah
  at: number;            // epoch ms
  timeLeftMs: { white: number; black: number };
}

export interface GameState {
  roomCode: string;
  status: GameStatus;
  timeControl: TimeControl;
  players: { white: Player | null; black: Player | null };
  fen: string;           // FEN current
  turn: Color;
  moves: MoveRecord[];
  result: GameResult | null;
  startedAt: number | null;
  lastMoveAt: number | null;   // untuk hitung clock
  drawOfferBy: Color | null;   // siapa yang nawarin draw
  rematchVotes: { white: boolean; black: boolean };
}

export interface Room {
  code: string;
  createdAt: number;
  game: GameState;
  // pemetaan player id → color
  seats: { white: string | null; black: string | null };
}

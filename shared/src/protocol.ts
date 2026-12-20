import type { Color, GameState, MoveRecord, GameResult } from './game.js';


// ===== Client → Server =====
export type ClientMessage =
  | { type: 'hello'; nickname: string; protocol: number }
  | { type: 'create_room'; timeControlKey: string; color?: Color | 'random' }
  | { type: 'join_room'; roomCode: string; nickname?: string }
  | { type: 'leave_room' }
  | { type: 'make_move'; roomCode: string; from: string; to: string; promotion?: 'q'|'r'|'b'|'n' }
  | { type: 'resign'; roomCode: string }
  | { type: 'offer_draw'; roomCode: string }
  | { type: 'accept_draw'; roomCode: string }
  | { type: 'decline_draw'; roomCode: string }
  | { type: 'rematch'; roomCode: string }
  | { type: 'ping'; t: number };

// ===== Server → Client =====
export type ServerMessage =
  | { type: 'welcome'; playerId: string; protocol: number }
  | { type: 'room_created'; roomCode: string; color: Color; game: GameState }
  | { type: 'room_joined'; roomCode: string; color: Color; game: GameState }
  | { type: 'room_update'; game: GameState }                // broadcast state baru
  | { type: 'game_start'; game: GameState }
  | { type: 'move_made'; move: MoveRecord; game: GameState }
  | { type: 'game_over'; result: GameState['result']; game: GameState }
  | { type: 'draw_offered'; by: Color }
  | { type: 'draw_declined' }
  | { type: 'opponent_disconnected'; graceMs: number }
  | { type: 'opponent_reconnected' }
  | { type: 'pong'; t: number }
  | { type: 'error'; code: ErrorCode; message: string };

export type ErrorCode =
  | 'BAD_MESSAGE'
  | 'BAD_PROTOCOL'
  | 'ROOM_NOT_FOUND'
  | 'ROOM_FULL'
  | 'NOT_IN_ROOM'
  | 'NOT_YOUR_TURN'
  | 'ILLEGAL_MOVE'
  | 'GAME_NOT_PLAYING'
  | 'NICKNAME_INVALID'
  | 'INTERNAL';

export interface HelloPayload { nickname: string; protocol: number }
export interface CreateRoomPayload { timeControlKey: string; color?: Color | 'random' }

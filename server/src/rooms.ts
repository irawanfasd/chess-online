import type { WebSocket } from 'ws';
import {
  DEFAULT_TIME_CONTROL,
  RECONNECT_GRACE_MS,
  TIME_CONTROLS,
  MAX_ROOMS,
  MAX_NICKNAME_LENGTH,
  type Color,
  type GameState,
  type Player,
  type Room,
} from '@chess/shared';
import { ChessGame } from './game.js';
import { generatePlayerId, generateRoomCode } from './ids.js';

export interface PlayerConnection {
  playerId: string;
  nickname: string;
  roomCode: string | null;
  color: Color | null;
  socket: WebSocket | null;
  connected: boolean;
}

export class RoomManager {
  private rooms = new Map<string, Room>();
  private games = new Map<string, ChessGame>();
  private players = new Map<string, PlayerConnection>();
  private disconnectTimers = new Map<string, NodeJS.Timeout>();

  // ===== players =====
  addConnection(nickname: string): PlayerConnection {
    const safeNick = nickname.trim().slice(0, MAX_NICKNAME_LENGTH) || 'anon';
    const conn: PlayerConnection = {
      playerId: generatePlayerId(),
      nickname: safeNick,
      roomCode: null,
      color: null,
      socket: null,
      connected: true,
    };
    this.players.set(conn.playerId, conn);
    return conn;
  }

  getByPlayerId(pid: string): PlayerConnection | undefined { return this.players.get(pid); }

  removeConnection(playerId: string): void {
    const conn = this.players.get(playerId);
    if (!conn) return;
    if (conn.roomCode) this.handleDisconnect(conn);
    this.players.delete(playerId);
  }

  // ===== rooms =====
  allRooms(): Room[] { return [...this.rooms.values()]; }
  getRoom(code: string): Room | undefined { return this.rooms.get(code); }
  getGame(code: string): ChessGame | undefined { return this.games.get(code); }

  createRoom(playerId: string, timeControlKey: string, colorPref: Color | 'random' | undefined): Room | null {
    if (this.rooms.size >= MAX_ROOMS) return null;
    const conn = this.players.get(playerId);
    if (!conn || conn.roomCode) return null;

    const tcKey = timeControlKey in TIME_CONTROLS ? timeControlKey : DEFAULT_TIME_CONTROL;
    const tc = TIME_CONTROLS[tcKey]!;
    const code = this.uniqueCode();
    const color: Color = colorPref === 'black' ? 'black'
      : colorPref === 'white' ? 'white'
      : Math.random() < 0.5 ? 'white' : 'black';

    const player: Player = {
      id: playerId, nickname: conn.nickname, color,
      connected: true, timeLeftMs: tc.initial * 1000,
    };
    const game: GameState = {
      roomCode: code,
      status: 'waiting',
      timeControl: tc,
      players: { white: null, black: null },
      fen: new ChessGame().fen(),
      turn: 'white',
      moves: [],
      result: null,
      startedAt: null,
      lastMoveAt: null,
      drawOfferBy: null,
      rematchVotes: { white: false, black: false },
    };
    if (color === 'white') game.players.white = player;
    else game.players.black = player;

    const room: Room = { code, createdAt: Date.now(), game, seats: { white: null, black: null } };
    if (color === 'white') room.seats.white = playerId; else room.seats.black = playerId;

    this.rooms.set(code, room);
    this.games.set(code, new ChessGame());
    conn.roomCode = code;
    conn.color = color;
    return room;
  }

  joinRoom(playerId: string, roomCode: string): { room: Room; color: Color } | { error: string } {
    const room = this.rooms.get(roomCode.toUpperCase());
    if (!room) return { error: 'ROOM_NOT_FOUND' };
    const conn = this.players.get(playerId);
    if (!conn) return { error: 'INTERNAL' };
    if (conn.roomCode === room.code) return { room, color: conn.color! };
    if (room.game.players.white && room.game.players.black) return { error: 'ROOM_FULL' };

    const color: Color = room.game.players.white ? 'black' : 'white';
    const tc = room.game.timeControl;
    const player: Player = {
      id: playerId, nickname: conn.nickname, color,
      connected: true, timeLeftMs: tc.initial * 1000,
    };
    if (color === 'white') { room.game.players.white = player; room.seats.white = playerId; }
    else { room.game.players.black = player; room.seats.black = playerId; }
    conn.roomCode = room.code;
    conn.color = color;

    if (room.game.players.white && room.game.players.black) {
      room.game.status = 'playing';
      room.game.startedAt = Date.now();
      room.game.lastMoveAt = Date.now();
    }
    return { room, color };
  }

  leaveRoom(playerId: string): Room | null {
    const conn = this.players.get(playerId);
    if (!conn || !conn.roomCode) return null;
    const code = conn.roomCode;
    const room = this.rooms.get(code);
    conn.roomCode = null;
    conn.color = null;
    if (!room) return null;

    if (room.game.players.white?.id === playerId) { room.game.players.white = null; room.seats.white = null; }
    if (room.game.players.black?.id === playerId) { room.game.players.black = null; room.seats.black = null; }

    if (!room.game.players.white && !room.game.players.black) {
      this.rooms.delete(code);
      this.games.delete(code);
      return room;
    }
    if (room.game.status === 'playing') {
      const remaining: Color = room.game.players.white ? 'white' : 'black';
      room.game.status = 'finished';
      room.game.result = { winner: remaining, reason: 'abandon' };
    }
    return room;
  }

  handleDisconnect(conn: PlayerConnection): void {
    const room = conn.roomCode ? this.rooms.get(conn.roomCode) : undefined;
    if (!room) return;
    const color = conn.color!;
    const p = room.game.players[color];
    if (p) p.connected = false;

    if (this.disconnectTimers.has(conn.playerId)) {
      clearTimeout(this.disconnectTimers.get(conn.playerId)!);
    }
    const roomCodeSnapshot: string = room.code;
    const t = setTimeout(() => {
      this.disconnectTimers.delete(conn.playerId);
      const room2 = this.rooms.get(roomCodeSnapshot);
      if (!room2 || room2.game.status !== 'playing') return;
      const me = room2.game.players[color];
      if (!me || me.connected) return;
      const opp: Color = color === 'white' ? 'black' : 'white';
      room2.game.status = 'finished';
      room2.game.result = { winner: opp, reason: 'abandon' };
    }, RECONNECT_GRACE_MS);
    this.disconnectTimers.set(conn.playerId, t);
  }

  reconnect(conn: PlayerConnection): void {
    const t = this.disconnectTimers.get(conn.playerId);
    if (t) { clearTimeout(t); this.disconnectTimers.delete(conn.playerId); }
    const room = conn.roomCode ? this.rooms.get(conn.roomCode) : undefined;
    if (room && conn.color) {
      const p = room.game.players[conn.color];
      if (p) p.connected = true;
    }
  }

  private uniqueCode(): string {
    for (let i = 0; i < 20; i++) {
      const c = generateRoomCode();
      if (!this.rooms.has(c)) return c;
    }
    throw new Error('room code space exhausted');
  }
}

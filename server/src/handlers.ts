import { WebSocket } from 'ws';
import {
  PROTOCOL_VERSION,
  type ClientMessage,
  type ServerMessage,
  type Color,
  type Room,
} from '@chess/shared';
import type { RoomManager, PlayerConnection } from './rooms.js';

function sendRaw(socket: WebSocket | null, msg: ServerMessage): void {
  if (socket && socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(msg));
  }
}

export function createHandler(rooms: RoomManager) {
  function send(conn: PlayerConnection, msg: ServerMessage): void {
    sendRaw(conn.socket, msg);
  }

  function broadcast(roomCode: string, msg: ServerMessage): void {
    const room = rooms.getRoom(roomCode);
    if (!room) return;
    for (const pid of [room.seats.white, room.seats.black]) {
      if (!pid) continue;
      const c = rooms.getByPlayerId(pid);
      if (c) send(c, msg);
    }
  }

  return function handle(conn: PlayerConnection, raw: unknown): void {
    if (!raw || typeof raw !== 'object' || typeof (raw as { type?: unknown }).type !== 'string') {
      return send(conn, { type: 'error', code: 'BAD_MESSAGE', message: 'invalid message' });
    }
    const msg = raw as ClientMessage;

    switch (msg.type) {
      case 'hello': {
        if (msg.protocol !== PROTOCOL_VERSION) {
          return send(conn, { type: 'error', code: 'BAD_PROTOCOL', message: `expected protocol ${PROTOCOL_VERSION}` });
        }
        const nick = (msg.nickname ?? '').trim().slice(0, 24);
        if (nick) conn.nickname = nick;
        return send(conn, { type: 'welcome', playerId: conn.playerId, protocol: PROTOCOL_VERSION });
      }

      case 'ping':
        return send(conn, { type: 'pong', t: msg.t });

      case 'create_room': {
        const room = rooms.createRoom(conn.playerId, msg.timeControlKey, msg.color);
        if (!room) return send(conn, { type: 'error', code: 'INTERNAL', message: 'cannot create room' });
        return send(conn, { type: 'room_created', roomCode: room.code, color: conn.color!, game: room.game });
      }

      case 'join_room': {
        const res = rooms.joinRoom(conn.playerId, msg.roomCode);
        if ('error' in res) {
          const code = res.error === 'ROOM_FULL' ? 'ROOM_FULL' : 'ROOM_NOT_FOUND';
          return send(conn, { type: 'error', code, message: res.error });
        }
        send(conn, { type: 'room_joined', roomCode: res.room.code, color: res.color, game: res.room.game });
        if (res.room.game.status === 'playing') {
          broadcast(res.room.code, { type: 'game_start', game: res.room.game });
        } else {
          broadcast(res.room.code, { type: 'room_update', game: res.room.game });
        }
        return;
      }

      case 'leave_room': {
        const room = rooms.leaveRoom(conn.playerId);
        if (room) broadcast(room.code, { type: 'room_update', game: room.game });
        return;
      }

      case 'make_move': {
        const room = rooms.getRoom(msg.roomCode);
        const game = rooms.getGame(msg.roomCode);
        if (!room || !game) return send(conn, { type: 'error', code: 'ROOM_NOT_FOUND', message: 'no room' });
        if (conn.roomCode !== msg.roomCode || !conn.color) return send(conn, { type: 'error', code: 'NOT_IN_ROOM', message: 'not in room' });
        if (room.game.status !== 'playing') return send(conn, { type: 'error', code: 'GAME_NOT_PLAYING', message: 'not playing' });
        if (room.game.turn !== conn.color) return send(conn, { type: 'error', code: 'NOT_YOUR_TURN', message: 'not your turn' });

        const timeLeftMs = {
          white: room.game.players.white?.timeLeftMs ?? 0,
          black: room.game.players.black?.timeLeftMs ?? 0,
        };
        const out = game.applyMove(msg, timeLeftMs);
        if (!out.ok) return send(conn, { type: 'error', code: 'ILLEGAL_MOVE', message: out.error });

        const inc = room.game.timeControl.increment * 1000;
        const p = room.game.players[conn.color];
        if (p) p.timeLeftMs += inc;

        room.game.moves.push(out.record);
        room.game.fen = out.fen;
        room.game.turn = out.nextTurn;
        room.game.lastMoveAt = out.record.at;
        room.game.drawOfferBy = null;

        broadcast(room.code, { type: 'move_made', move: out.record, game: room.game });

        if (out.result) {
          room.game.status = 'finished';
          room.game.result = out.result;
          broadcast(room.code, { type: 'game_over', result: out.result, game: room.game });
        }
        return;
      }

      case 'resign': {
        const room = rooms.getRoom(msg.roomCode);
        if (!room || conn.roomCode !== msg.roomCode || !conn.color) return;
        if (room.game.status !== 'playing') return;
        const winner: Color = conn.color === 'white' ? 'black' : 'white';
        room.game.status = 'finished';
        room.game.result = { winner, reason: 'resign' };
        broadcast(room.code, { type: 'game_over', result: room.game.result, game: room.game });
        return;
      }

      case 'offer_draw': {
        const room = rooms.getRoom(msg.roomCode);
        if (!room || conn.roomCode !== msg.roomCode || !conn.color) return;
        if (room.game.status !== 'playing') return;
        room.game.drawOfferBy = conn.color;
        broadcast(room.code, { type: 'draw_offered', by: conn.color });
        return;
      }

      case 'accept_draw': {
        const room = rooms.getRoom(msg.roomCode);
        if (!room || conn.roomCode !== msg.roomCode || !conn.color) return;
        if (!room.game.drawOfferBy || room.game.drawOfferBy === conn.color) return;
        room.game.status = 'finished';
        room.game.result = { winner: null, reason: 'agreement' };
        broadcast(room.code, { type: 'game_over', result: room.game.result, game: room.game });
        return;
      }

      case 'decline_draw': {
        const room = rooms.getRoom(msg.roomCode);
        if (!room || conn.roomCode !== msg.roomCode || !conn.color) return;
        room.game.drawOfferBy = null;
        broadcast(room.code, { type: 'draw_declined' });
        return;
      }

      case 'rematch': {
        const room = rooms.getRoom(msg.roomCode);
        if (!room || conn.roomCode !== msg.roomCode || !conn.color) return;
        if (room.game.status !== 'finished') return;
        room.game.rematchVotes[conn.color] = true;
        const both = room.game.rematchVotes.white && room.game.rematchVotes.black;
        if (!both) {
          broadcast(room.code, { type: 'room_update', game: room.game });
          return;
        }
        const w = room.game.players.white;
        const b = room.game.players.black;
        if (w) { w.color = 'black'; w.timeLeftMs = room.game.timeControl.initial * 1000; }
        if (b) { b.color = 'white'; b.timeLeftMs = room.game.timeControl.initial * 1000; }
        room.game.players.white = b;
        room.game.players.black = w;
        room.seats.white = b?.id ?? null;
        room.seats.black = w?.id ?? null;

        for (const pid of [room.seats.white, room.seats.black]) {
          if (!pid) continue;
          const c = rooms.getByPlayerId(pid);
          if (c) c.color = c.color === 'white' ? 'black' : 'white';
        }

        const engine = rooms.getGame(room.code);
        if (engine) {
          engine.reset();
          room.game.fen = engine.fen();
        }
        room.game.status = 'playing';
        room.game.result = null;
        room.game.moves = [];
        room.game.turn = 'white';
        room.game.startedAt = Date.now();
        room.game.lastMoveAt = Date.now();
        room.game.drawOfferBy = null;
        room.game.rematchVotes = { white: false, black: false };

        broadcast(room.code, { type: 'game_start', game: room.game });
        return;
      }

      default:
        return send(conn, { type: 'error', code: 'BAD_MESSAGE', message: 'unknown type' });
    }
  };
}

import { create } from 'zustand';
import { PROTOCOL_VERSION, type Color, type GameState, type ServerMessage } from '@chess/shared';
import { ws } from '../lib/ws';

let listenerRegistered = false;

interface AppState {
  connected: boolean;
  playerId: string | null;
  nickname: string;
  roomCode: string | null;
  myColor: Color | null;
  game: GameState | null;
  error: string | null;
  drawOfferPending: boolean;
  opponentDisconnected: boolean;
  graceMs: number | null;

  setNickname: (n: string) => void;
  connect: () => void;
  sendHello: () => void;
  createRoom: (tcKey: string, color: Color | 'random') => void;
  joinRoom: (code: string) => void;
  leaveRoom: () => void;
  makeMove: (from: string, to: string, promotion?: 'q' | 'r' | 'b' | 'n') => void;
  resign: () => void;
  offerDraw: () => void;
  acceptDraw: () => void;
  declineDraw: () => void;
  rematch: () => void;
  clearError: () => void;
  _handleMessage: (msg: ServerMessage) => void;
}

export const useGame = create<AppState>((set, get) => ({
  connected: false,
  playerId: null,
  nickname: '',
  roomCode: null,
  myColor: null,
  game: null,
  error: null,
  drawOfferPending: false,
  opponentDisconnected: false,
  graceMs: null,

  setNickname: (n) => set({ nickname: n }),

  connect: () => {
    if (!listenerRegistered) {
      ws.onMessage((msg) => get()._handleMessage(msg));
      listenerRegistered = true;
    }
    ws.connect();
  },

  sendHello: () => {
    ws.send({ type: 'hello', nickname: get().nickname || 'anon', protocol: PROTOCOL_VERSION });
  },

  createRoom: (tcKey, color) => {
    ws.send({ type: 'create_room', timeControlKey: tcKey, color });
  },

  joinRoom: (code) => {
    ws.send({ type: 'join_room', roomCode: code.trim().toUpperCase() });
  },

  leaveRoom: () => {
    ws.send({ type: 'leave_room' });
    set({
      roomCode: null, myColor: null, game: null,
      drawOfferPending: false, opponentDisconnected: false,
    });
  },

  makeMove: (from, to, promotion) => {
    const { roomCode } = get();
    if (!roomCode) return;
    if (promotion) {
      ws.send({ type: 'make_move', roomCode, from, to, promotion });
    } else {
      ws.send({ type: 'make_move', roomCode, from, to });
    }
  },

  resign: () => {
    const { roomCode } = get();
    if (roomCode) ws.send({ type: 'resign', roomCode });
  },

  offerDraw: () => {
    const { roomCode } = get();
    if (roomCode) ws.send({ type: 'offer_draw', roomCode });
  },

  acceptDraw: () => {
    const { roomCode } = get();
    if (roomCode) ws.send({ type: 'accept_draw', roomCode });
    set({ drawOfferPending: false });
  },

  declineDraw: () => {
    const { roomCode } = get();
    if (roomCode) ws.send({ type: 'decline_draw', roomCode });
    set({ drawOfferPending: false });
  },

  rematch: () => {
    const { roomCode } = get();
    if (roomCode) ws.send({ type: 'rematch', roomCode });
  },

  clearError: () => set({ error: null }),

  _handleMessage: (msg) => {
    switch (msg.type) {
      case 'welcome':
        set({ connected: true, playerId: msg.playerId });
        break;
      case 'room_created':
      case 'room_joined':
        set({ roomCode: msg.roomCode, myColor: msg.color, game: msg.game });
        break;
      case 'room_update':
      case 'move_made':
      case 'game_over':
        set({ game: msg.game });
        break;
      case 'game_start':
        set({ game: msg.game, drawOfferPending: false, opponentDisconnected: false });
        break;
      case 'draw_offered':
        set({ drawOfferPending: true });
        break;
      case 'draw_declined':
        set({ drawOfferPending: false });
        break;
      case 'opponent_disconnected':
        set({ opponentDisconnected: true, graceMs: msg.graceMs });
        break;
      case 'opponent_reconnected':
        set({ opponentDisconnected: false, graceMs: null });
        break;
      case 'error':
        set({ error: `${msg.code}: ${msg.message}` });
        break;
      case 'pong':
        break;
    }
  },
}));

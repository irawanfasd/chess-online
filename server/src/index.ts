import fs from 'node:fs';
import Fastify from 'fastify';
import fastifyStatic from '@fastify/static';
import { WebSocketServer } from 'ws';
import { WS_PATH, type ServerMessage } from '@chess/shared';
import { CLIENT_DIST, HOST, PORT } from './config.js';
import { RoomManager, type PlayerConnection } from './rooms.js';
import { ClockManager } from './clock.js';
import { createHandler } from './handlers.js';

const app = Fastify({ logger: { level: process.env.LOG_LEVEL ?? 'info' } });

app.get('/healthz', async () => ({ ok: true, uptime: process.uptime() }));

if (fs.existsSync(CLIENT_DIST)) {
  await app.register(fastifyStatic, { root: CLIENT_DIST });
  app.setNotFoundHandler((req, reply) => {
    if (req.method === 'GET' && !req.url.startsWith(WS_PATH)) {
      return reply.sendFile('index.html');
    }
    return reply.code(404).send({ error: 'not_found' });
  });
} else {
  app.log.warn(`client/dist tidak ditemukan di ${CLIENT_DIST} (jalankan npm run build)`);
}

const rooms = new RoomManager();
const handle = createHandler(rooms);

const clock = new ClockManager(
  () => rooms.allRooms(),
  (roomCode, result) => {
    const room = rooms.getRoom(roomCode);
    if (!room) return;
    room.game.status = 'finished';
    room.game.result = result;
    for (const pid of [room.seats.white, room.seats.black]) {
      if (!pid) continue;
      const c = rooms.getByPlayerId(pid);
      if (c && c.socket && c.socket.readyState === 1) {
        const payload: ServerMessage = { type: 'game_over', result, game: room.game };
        c.socket.send(JSON.stringify(payload));
      }
    }
  },
);
clock.start();

const wss = new WebSocketServer({ noServer: true, maxPayload: 16 * 1024 });

app.server.on('upgrade', (req, socket, head) => {
  const { pathname } = new URL(req.url ?? '/', 'http://localhost');
  if (pathname !== WS_PATH) { socket.destroy(); return; }
  wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));
});

wss.on('connection', (ws) => {
  const conn: PlayerConnection = rooms.addConnection('anon');
  conn.socket = ws;

  ws.on('error', (err) => app.log.warn({ err }, 'ws error'));

  ws.on('message', (data) => {
    let parsed: unknown;
    try {
      parsed = JSON.parse(data.toString());
    } catch {
      ws.send(JSON.stringify({ type: 'error', code: 'BAD_MESSAGE', message: 'invalid JSON' }));
      return;
    }
    try {
      handle(conn, parsed);
    } catch (err) {
      app.log.error({ err }, 'handler error');
      ws.send(JSON.stringify({ type: 'error', code: 'INTERNAL', message: 'internal error' }));
    }
  });

  ws.on('close', () => {
    conn.socket = null;
    rooms.removeConnection(conn.playerId);
  });
});

process.on('uncaughtException', (err) => app.log.error({ err }, 'uncaughtException'));
process.on('unhandledRejection', (err) => app.log.error({ err }, 'unhandledRejection'));

const shutdown = async (signal: string) => {
  app.log.info(`${signal} diterima, shutting down`);
  clock.stop();
  for (const client of wss.clients) client.close(1001, 'server shutdown');
  wss.close();
  await app.close();
  process.exit(0);
};
process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));

await app.listen({ port: PORT, host: HOST });

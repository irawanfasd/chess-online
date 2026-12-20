# Chess Online
https://github.com/irawanfasd/chess-online/blob/main/screen.jpg?raw=true
Multiplayer real-time chess. React + Fastify + WebSocket. Share a 6-char room code and play instantly.

Live demo: https://lmsmoodletest.xyz

## Features

- Real-time multiplayer over WebSocket
- Room codes (6 chars, e.g. X7K9PQ)
- Time controls: bullet_1_0, blitz_3_2, blitz_5_0, rapid_10_0, rapid_15_10
- Server-side validation with chess.js
- Resign, draw offers, rematch
- Reconnect grace (30s)
- Drag and drop board (react-chessboard) with promotion dialog
- SAN move list, live updated
- Monorepo with shared TypeScript protocol

## Stack

| Layer | Stack |
|---|---|
| Client | React 18, Vite 8, TypeScript, TailwindCSS, react-chessboard, chess.js, zustand |
| Server | Node.js 22+, Fastify, ws, chess.js, nanoid |
| Deploy | systemd, Cloudflare Tunnel |

## Architecture

- Single port 3100: HTTP static + WS at /ws
- State in memory: Map<roomCode, Room>, Map<roomCode, ChessGame>
- Clock ticks 250ms server-side; timeout triggers game_over
- Reconnect: 30s grace, then forfeit

## Structure

    chess-online/
      shared/src/    constants.ts, game.ts, protocol.ts, index.ts
      server/src/    index.ts, config.ts, rooms.ts, game.ts,
                     clock.ts, handlers.ts, ids.ts
      client/src/    main.tsx, App.tsx, lib/ws.ts, state/game.ts,
                     components/{Lobby,Board,Clock,MoveList}.tsx
      package.json   npm workspaces root

## Quick start

    git clone https://github.com/irawanfasd/chess-online.git
    cd chess-online
    npm install
    npm run build
    npm start

Open http://localhost:3100

## Scripts

| Command | Description |
|---|---|
| npm run typecheck | tsc --noEmit all workspaces |
| npm run lint | ESLint |
| npm run build | shared -> server -> client bundles |
| npm start | node server/dist/index.js |

## Environment variables

| Var | Default | Description |
|---|---|---|
| PORT | 3100 | HTTP + WS port |
| HOST | 127.0.0.1 | Bind address |
| NODE_ENV | - | production serves client/dist |
| APP_ROOT | repo root | Override app root (used by systemd) |
| NODE_OPTIONS | - | e.g. --max-old-space-size=384 for low RAM |
| LOG_LEVEL | info | Fastify log level |

## WebSocket protocol

v1, JSON messages. Full types in shared/src/protocol.ts.

Client -> Server: hello, create_room, join_room, leave_room, make_move, resign, offer_draw, accept_draw, decline_draw, rematch, ping

Server -> Client: welcome, room_created, room_joined, room_update, game_start, move_made, game_over, draw_offered, draw_declined, opponent_disconnected, opponent_reconnected, pong, error

Example:

    C -> {"type":"hello","nickname":"alice","protocol":1}
    S <- {"type":"welcome","playerId":"...","protocol":1}
    C -> {"type":"create_room","timeControlKey":"blitz_5_0"}
    S <- {"type":"room_created","roomCode":"X7K9PQ","color":"white","game":{}}
    C -> {"type":"make_move","roomCode":"X7K9PQ","from":"e2","to":"e4"}
    S <- {"type":"move_made","move":{"san":"e4"},"game":{}}

## Deploy

1. npm install && npm run build
2. Create systemd unit at /etc/systemd/system/chess-online.service
3. sudo systemctl enable --now chess-online
4. cloudflared ingress: your-domain.com -> http://localhost:3100
5. sudo systemctl restart cloudflared

Example unit:

    [Unit]
    Description=Chess Online
    After=network-online.target
    RequiresMountsFor=/mnt/usb

    [Service]
    User=irawan
    WorkingDirectory=/mnt/usb/projects/chess-online
    Environment=NODE_ENV=production
    Environment=PORT=3100
    Environment=HOST=127.0.0.1
    Environment=NODE_OPTIONS=--max-old-space-size=384
    ExecStart=/home/irawan/.nvm/versions/node/v24.23.0/bin/node server/dist/index.js
    Restart=on-failure
    MemoryMax=500M

    [Install]
    WantedBy=multi-user.target

## How to play

1. Enter nickname
2. Create Room, pick time control and color, share code
3. Friend joins with code
4. Play. Side panel: Resign, Offer Draw, Rematch

## Known limitations

- In-memory state (server restart loses games)
- No accounts, no rating
- Single server, no horizontal scaling
- opponent_disconnected/reconnected broadcast is planned
- No chat, no PGN export (yet)

## Roadmap

- Broadcast disconnect/reconnect
- Proper reconnect flow
- Spectators
- Move sounds + last-move highlight
- PGN export
- Rating/Elo
- Chat

## License

MIT (c) irawanfasd

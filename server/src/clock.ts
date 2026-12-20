import type { Color, Room } from '@chess/shared';

export class ClockManager {
  private timer: NodeJS.Timeout | null = null;
  private lastTick = Date.now();

  constructor(
    private getRooms: () => Room[],
    private onTimeout: (roomCode: string, result: { winner: Color; reason: 'timeout' }) => void,
  ) {}

  start(): void {
    if (this.timer) return;
    this.lastTick = Date.now();
    this.timer = setInterval(() => this.tick(), 250);
  }

  stop(): void {
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
  }

  private tick(): void {
    const now = Date.now();
    const dt = now - this.lastTick;
    this.lastTick = now;

    for (const room of this.getRooms()) {
      const g = room.game;
      if (g.status !== 'playing') continue;
      const side = g.turn;
      const p = g.players[side];
      if (!p) continue;
      p.timeLeftMs = Math.max(0, p.timeLeftMs - dt);
      if (p.timeLeftMs === 0) {
        const winner: Color = side === 'white' ? 'black' : 'white';
        this.onTimeout(room.code, { winner, reason: 'timeout' });
      }
    }
  }
}

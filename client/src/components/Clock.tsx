import { useEffect, useState } from 'react';
import type { Color } from '@chess/shared';
import { useGame } from '../state/game';

export function Clock({ color }: { color: Color }) {
  const game = useGame((s) => s.game);
  const [displayMs, setDisplayMs] = useState(0);

  useEffect(() => {
    if (!game) return;
    setDisplayMs(game.players[color]?.timeLeftMs ?? 0);
  }, [game, color]);

  useEffect(() => {
    if (!game || game.status !== 'playing') return;
    if (game.turn !== color) return;
    let last = Date.now();
    const iv = setInterval(() => {
      const now = Date.now();
      const dt = now - last;
      last = now;
      setDisplayMs((prev) => Math.max(0, prev - dt));
    }, 100);
    return () => clearInterval(iv);
  }, [game, color]);

  const totalSec = Math.floor(displayMs / 1000);
  const mm = Math.floor(totalSec / 60).toString().padStart(2, '0');
  const ss = (totalSec % 60).toString().padStart(2, '0');
  const low = displayMs < 30_000 && game?.status === 'playing' && game.turn === color;

  return (
    <div className={`px-4 py-2 rounded font-mono text-lg min-w-[100px] ${
      low ? 'bg-red-900 text-red-100 animate-pulse' : 'bg-slate-800 text-slate-100'
    }`}>
      <div className="text-xs text-slate-400 mb-0.5 capitalize">{color}</div>
      <div>{mm}:{ss}</div>
    </div>
  );
}

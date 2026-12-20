import { useState } from 'react';
import { Chessboard } from 'react-chessboard';
import { Chess } from 'chess.js';
import { useGame } from '../state/game';

export function Board() {
  const game = useGame((s) => s.game);
  const myColor = useGame((s) => s.myColor);
  const makeMove = useGame((s) => s.makeMove);
  const [pendingPromotion, setPendingPromotion] = useState<{ from: string; to: string } | null>(null);

  if (!game || !myColor) return null;

  const isMyTurn = game.turn === myColor && game.status === 'playing';

  const onDrop = (from: string, to: string): boolean => {
    if (!isMyTurn) return false;
    if (pendingPromotion) return false;

    const chess = new Chess(game.fen);
    let mv;
    try {
      mv = chess.move({ from, to, promotion: 'q' });
    } catch {
      return false;
    }
    if (!mv) return false;

    if (mv.flags.includes('p')) {
      setPendingPromotion({ from, to });
      return false;
    }

    makeMove(from, to);
    return true;
  };

  return (
    <>
      <div className="aspect-square w-full max-w-[600px] mx-auto">
        <Chessboard
          position={game.fen}
          onPieceDrop={onDrop}
          boardOrientation={myColor}
          customBoardStyle={{ borderRadius: '8px', boxShadow: '0 4px 12px rgba(0,0,0,0.4)' }}
          customDarkSquareStyle={{ backgroundColor: '#4a7c59' }}
          customLightSquareStyle={{ backgroundColor: '#e8e2d0' }}
        />
      </div>

      {pendingPromotion && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-slate-800 p-6 rounded-lg border border-slate-600 space-y-3">
            <div className="text-center font-semibold">Promote to:</div>
            <div className="flex gap-2">
              {(['q', 'r', 'b', 'n'] as const).map((p) => (
                <button
                  key={p}
                  onClick={() => {
                    makeMove(pendingPromotion.from, pendingPromotion.to, p);
                    setPendingPromotion(null);
                  }}
                  className="px-4 py-3 bg-slate-700 hover:bg-emerald-600 rounded text-2xl"
                >
                  {p === 'q' ? '♕' : p === 'r' ? '♖' : p === 'b' ? '♗' : '♘'}
                </button>
              ))}
            </div>
            <button
              onClick={() => setPendingPromotion(null)}
              className="w-full py-1 text-sm text-slate-400 hover:text-slate-200"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </>
  );
}

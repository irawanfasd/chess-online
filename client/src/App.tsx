import { useEffect } from 'react';
import { Lobby } from './components/Lobby';
import { Board } from './components/Board';
import { Clock } from './components/Clock';
import { MoveList } from './components/MoveList';
import { useGame } from './state/game';

export default function App() {
  const connect = useGame((s) => s.connect);
  const connected = useGame((s) => s.connected);
  const roomCode = useGame((s) => s.roomCode);
  const game = useGame((s) => s.game);
  const myColor = useGame((s) => s.myColor);
  const opponentDisconnected = useGame((s) => s.opponentDisconnected);
  const drawOfferPending = useGame((s) => s.drawOfferPending);
  const error = useGame((s) => s.error);
  const clearError = useGame((s) => s.clearError);
  const leaveRoom = useGame((s) => s.leaveRoom);
  const resign = useGame((s) => s.resign);
  const offerDraw = useGame((s) => s.offerDraw);
  const acceptDraw = useGame((s) => s.acceptDraw);
  const declineDraw = useGame((s) => s.declineDraw);
  const rematch = useGame((s) => s.rematch);

  useEffect(() => {
    connect();
  }, [connect]);

  if (!roomCode || !game || !myColor) {
    return <Lobby />;
  }

  const opponentColor = myColor === 'white' ? 'black' : 'white';
  const opp = game.players[opponentColor];
  const me = game.players[myColor];
  const isMyTurn = game.turn === myColor;
  const finished = game.status === 'finished';
  const winner = game.result?.winner;

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 p-4">
      <div className="max-w-6xl mx-auto">
        <header className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold">♟ Chess Online</h1>
            <span className="text-xs text-slate-400 font-mono">room: {roomCode}</span>
            {!connected && <span className="text-xs text-red-400">disconnected</span>}
          </div>
          <button onClick={leaveRoom} className="px-3 py-1 text-sm bg-slate-800 hover:bg-slate-700 rounded">
            Leave
          </button>
        </header>

        {error && (
          <div className="bg-red-900/50 border border-red-700 rounded p-2 text-sm mb-4">
            {error}
            <button onClick={clearError} className="float-right text-red-400 hover:text-red-200">×</button>
          </div>
        )}

        {opponentDisconnected && !finished && (
          <div className="bg-yellow-900/50 border border-yellow-700 rounded p-2 text-sm mb-4">
            Opponent disconnected — waiting for reconnect...
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-sm">
                <div className="font-semibold">{opp?.nickname ?? 'waiting...'}</div>
                <div className="text-xs text-slate-400 capitalize">{opponentColor}</div>
              </div>
              <Clock color={opponentColor} />
            </div>

            <Board />

            <div className="flex items-center justify-between">
              <div className="text-sm">
                <div className="font-semibold">{me?.nickname ?? 'you'}</div>
                <div className="text-xs text-slate-400 capitalize">{myColor}</div>
              </div>
              <Clock color={myColor} />
            </div>

            {game.status === 'waiting' && (
              <div className="text-center text-slate-400 text-sm">
                Waiting for opponent... share code{' '}
                <span className="font-mono font-bold text-emerald-400">{roomCode}</span>
              </div>
            )}
            {game.status === 'playing' && (
              <div className="text-center text-sm">
                {isMyTurn ? (
                  <span className="text-emerald-400 font-semibold">Your turn</span>
                ) : (
                  <span className="text-slate-400">Opponent's turn</span>
                )}
              </div>
            )}
            {finished && game.result && (
              <div className="text-center p-3 bg-slate-800 rounded">
                <div className="text-lg font-bold">
                  {winner ? (winner === myColor ? '🎉 You won!' : '😞 You lost') : '🤝 Draw'}
                </div>
                <div className="text-xs text-slate-400 mt-1">by {game.result.reason}</div>
              </div>
            )}
          </div>

          <aside className="space-y-3">
            <MoveList />

            {game.status === 'playing' && (
              <div className="space-y-2">
                <button onClick={resign} className="w-full py-2 bg-red-600 hover:bg-red-500 rounded text-sm">
                  Resign
                </button>
                {!drawOfferPending ? (
                  <button onClick={offerDraw} className="w-full py-2 bg-slate-700 hover:bg-slate-600 rounded text-sm">
                    Offer Draw
                  </button>
                ) : (
                  <div className="space-y-2">
                    <div className="text-xs text-center text-yellow-400">Opponent offered a draw</div>
                    <div className="flex gap-2">
                      <button onClick={acceptDraw} className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 rounded text-sm">Accept</button>
                      <button onClick={declineDraw} className="flex-1 py-2 bg-slate-700 hover:bg-slate-600 rounded text-sm">Decline</button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {finished && (
              <button onClick={rematch} className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 rounded text-sm font-medium">
                Request Rematch
              </button>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}

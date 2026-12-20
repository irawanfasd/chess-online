import { useState } from 'react';
import { TIME_CONTROLS, type Color } from '@chess/shared';
import { useGame } from '../state/game';

export function Lobby() {
  const nickname = useGame((s) => s.nickname);
  const setNickname = useGame((s) => s.setNickname);
  const createRoom = useGame((s) => s.createRoom);
  const joinRoom = useGame((s) => s.joinRoom);
  const sendHello = useGame((s) => s.sendHello);
  const error = useGame((s) => s.error);
  const clearError = useGame((s) => s.clearError);

  const [tcKey, setTcKey] = useState('blitz_5_0');
  const [color, setColor] = useState<Color | 'random'>('random');
  const [joinCode, setJoinCode] = useState('');

  const handleCreate = () => {
    if (!nickname.trim()) return;
    clearError();
    sendHello();
    setTimeout(() => createRoom(tcKey, color), 150);
  };

  const handleJoin = () => {
    if (!nickname.trim() || !joinCode.trim()) return;
    clearError();
    sendHello();
    setTimeout(() => joinRoom(joinCode), 150);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-900 text-slate-100 p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <h1 className="text-4xl font-bold mb-2">♟ Chess Online</h1>
          <p className="text-slate-400 text-sm">Multiplayer real-time · v1</p>
        </div>

        <div className="bg-slate-800 rounded-lg p-6 space-y-4 border border-slate-700">
          <div>
            <label className="block text-sm font-medium mb-1">Nickname</label>
            <input
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              maxLength={24}
              placeholder="your name"
              className="w-full px-3 py-2 bg-slate-900 border border-slate-600 rounded focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="border-t border-slate-700 pt-4">
            <h2 className="font-semibold mb-3">Create Room</h2>
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Time Control</label>
                <select
                  value={tcKey}
                  onChange={(e) => setTcKey(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-600 rounded"
                >
                  {Object.entries(TIME_CONTROLS).map(([k, v]) => (
                    <option key={k} value={k}>{k} ({v.initial}s + {v.increment}s)</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Your Color</label>
                <div className="flex gap-2">
                  {(['white', 'black', 'random'] as const).map((c) => (
                    <button
                      key={c}
                      onClick={() => setColor(c)}
                      className={`flex-1 px-3 py-2 rounded border text-sm capitalize ${
                        color === c
                          ? 'bg-emerald-600 border-emerald-500'
                          : 'bg-slate-900 border-slate-600 hover:border-slate-500'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
              <button
                onClick={handleCreate}
                disabled={!nickname.trim()}
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 disabled:text-slate-500 rounded font-medium"
              >
                Create Room
              </button>
            </div>
          </div>

          <div className="border-t border-slate-700 pt-4">
            <h2 className="font-semibold mb-3">Join Room</h2>
            <div className="flex gap-2">
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                maxLength={6}
                placeholder="ROOM CODE"
                className="flex-1 px-3 py-2 bg-slate-900 border border-slate-600 rounded font-mono uppercase tracking-wider"
              />
              <button
                onClick={handleJoin}
                disabled={!nickname.trim() || !joinCode.trim()}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 disabled:text-slate-500 rounded font-medium"
              >
                Join
              </button>
            </div>
          </div>

          {error && (
            <div className="bg-red-900/50 border border-red-700 rounded p-2 text-sm text-red-200">
              {error}
              <button onClick={clearError} className="float-right text-red-400 hover:text-red-200">×</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

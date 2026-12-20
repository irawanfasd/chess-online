import { useGame } from '../state/game';

export function MoveList() {
  const game = useGame((s) => s.game);
  if (!game) return null;

  const pairs = [];
  for (let i = 0; i < game.moves.length; i += 2) {
    pairs.push({
      num: Math.floor(i / 2) + 1,
      white: game.moves[i]?.san,
      black: game.moves[i + 1]?.san,
    });
  }

  return (
    <div className="bg-slate-800 rounded p-3 max-h-[400px] overflow-y-auto text-sm font-mono">
      {pairs.length === 0 ? (
        <div className="text-slate-500 text-center py-4">no moves yet</div>
      ) : (
        <table className="w-full">
          <tbody>
            {pairs.map((p) => (
              <tr key={p.num} className="border-b border-slate-700 last:border-0">
                <td className="text-slate-500 py-1 w-8">{p.num}.</td>
                <td className="text-slate-100 py-1">{p.white ?? ''}</td>
                <td className="text-slate-100 py-1">{p.black ?? ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

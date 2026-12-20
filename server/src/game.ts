import { Chess } from 'chess.js';
import type { Color, GameResult, MoveRecord } from '@chess/shared';

export interface ApplyMoveInput {
  from: string;
  to: string;
  promotion?: 'q' | 'r' | 'b' | 'n';
}

export type ApplyMoveOutput =
  | { ok: true; record: MoveRecord; nextTurn: Color; result: GameResult | null; fen: string }
  | { ok: false; error: string };

export class ChessGame {
  private chess: Chess;

  constructor(fen?: string) {
    this.chess = new Chess(fen);
  }

  reset(fen?: string): void {
    this.chess = new Chess(fen);
  }

  fen(): string { return this.chess.fen(); }
  turn(): Color { return this.chess.turn() === 'w' ? 'white' : 'black'; }

  applyMove(input: ApplyMoveInput, timeLeftMs: { white: number; black: number }): ApplyMoveOutput {
    const moveInput: { from: string; to: string; promotion?: string } = {
      from: input.from,
      to: input.to,
    };
    if (input.promotion) moveInput.promotion = input.promotion;

    let mv;
    try {
      mv = this.chess.move(moveInput);
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    }
    if (!mv) return { ok: false, error: 'illegal move' };

    const record: MoveRecord = {
      from: mv.from,
      to: mv.to,
      san: mv.san,
      fen: this.chess.fen(),
      at: Date.now(),
      timeLeftMs: { ...timeLeftMs },
    };
    if (mv.promotion) {
      record.promotion = mv.promotion as MoveRecord['promotion'] & string;
    }

    return {
      ok: true,
      record,
      nextTurn: this.turn(),
      result: this.detectResult(),
      fen: this.chess.fen(),
    };
  }

  detectResult(): GameResult | null {
    if (this.chess.isCheckmate()) return { winner: this.turn() === 'white' ? 'black' : 'white', reason: 'checkmate' };
    if (this.chess.isStalemate()) return { winner: null, reason: 'stalemate' };
    if (this.chess.isThreefoldRepetition()) return { winner: null, reason: 'threefold' };
    if (this.chess.isInsufficientMaterial()) return { winner: null, reason: 'insufficient' };
    if (this.chess.isDraw()) return { winner: null, reason: 'draw' };
    return null;
  }

  pgn(): string { return this.chess.pgn(); }
}

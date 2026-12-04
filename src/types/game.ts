import type { Placements } from './board.ts';
import type { Difficulty } from './challenge.ts';

/** `validated`: la única validación ya se realizó; la edición queda bloqueada. */
export type GameStatus = 'idle' | 'playing' | 'validated';

export interface GameState {
  status: GameStatus;
  difficulty: Difficulty | null;
  challengeId: string | null;
  placements: Placements;
  /** Marcas de tiempo en ms (el cronómetro se calcula por diferencia). */
  startedAt: number | null;
  finishedAt: number | null;
}

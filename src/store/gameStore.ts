import { useStore } from 'zustand';
import { createStore, type StoreApi } from 'zustand/vanilla';
import { cardsById } from '../data/cards/index.ts';
import { challenges } from '../data/challenges/index.ts';
import { canPlaceCard } from '../engine/compatibility.ts';
import { buildErrors, type ExplainedError } from '../engine/errors.ts';
import type { EvaluationResult } from '../engine/evaluationTypes.ts';
import { calculateScore, type ScoreResult } from '../engine/scoring.ts';
import { validateSolution } from '../engine/validateSolution.ts';
import type { Placements } from '../types/board.ts';
import type { Challenge, Difficulty } from '../types/challenge.ts';
import type { GameState } from '../types/game.ts';

/** Resultado de la única validación de la partida. */
export interface GameResult {
  evaluation: EvaluationResult;
  score: ScoreResult;
  errors: ExplainedError[];
  /** finishedAt − startedAt, en ms (nunca negativo). */
  elapsedMs: number;
}

export interface GameData extends GameState {
  result: GameResult | null;
}

/** Motivo por el que el store ignora una acción. El estado no cambia en ningún caso de rechazo. */
export type RejectReason =
  | 'not-idle'
  | 'not-playing'
  | 'unknown-challenge'
  | 'difficulty-mismatch'
  | 'unknown-slot'
  | 'unknown-card'
  | 'card-not-available'
  | 'incompatible-placement'
  | 'empty-slot';

export type ActionResult = { ok: true } | { ok: false; reason: RejectReason };

export interface GameActions {
  selectDifficulty: (difficulty: Difficulty) => ActionResult;
  startChallenge: (challengeId: string, now: number) => ActionResult;
  placeCard: (slotId: string, cardId: string) => ActionResult;
  removeCard: (slotId: string) => ActionResult;
  validate: (now: number) => ActionResult;
  reset: () => void;
}

export type GameStore = GameData & GameActions;

export const initialGameState: GameData = Object.freeze({
  status: 'idle',
  difficulty: null,
  challengeId: null,
  placements: Object.freeze({}),
  startedAt: null,
  finishedAt: null,
  result: null,
});

const challengesById: ReadonlyMap<string, Challenge> = new Map(challenges.map((c) => [c.id, c]));

const OK: ActionResult = { ok: true };
const rechazo = (reason: RejectReason): ActionResult => ({ ok: false, reason });

export function challengeOf(state: GameData): Challenge | undefined {
  return state.challengeId === null ? undefined : challengesById.get(state.challengeId);
}

function sinEspacio(placements: Placements, slotId: string): Placements {
  return Object.fromEntries(Object.entries(placements).filter(([id]) => id !== slotId));
}

function slotDeCarta(placements: Placements, cardId: string): string | undefined {
  return Object.entries(placements).find(([, id]) => id === cardId)?.[0];
}

/**
 * Coloca o mueve una carta. Primero la retira de su espacio de origen y luego pregunta
 * al motor; si el motor la rechaza, el estado no cambia (la carta sigue en su origen).
 * La carta que ocupaba el destino vuelve al inventario.
 */
function colocar(state: GameData, slotId: string, cardId: string): Placements | RejectReason {
  const challenge = challengeOf(state);
  if (state.status !== 'playing' || challenge === undefined) return 'not-playing';
  const slot = challenge.slots.find((s) => s.id === slotId);
  if (slot === undefined) return 'unknown-slot';
  const card = cardsById.get(cardId);
  if (card === undefined) return 'unknown-card';
  if (!challenge.availableCardIds.includes(cardId)) return 'card-not-available';

  const origen = slotDeCarta(state.placements, cardId);
  const sinOrigen = origen === undefined ? state.placements : sinEspacio(state.placements, origen);
  const resto = sinEspacio(sinOrigen, slotId);
  if (!canPlaceCard(slot, card, Object.values(resto))) return 'incompatible-placement';
  return { ...resto, [slotId]: cardId };
}

function evaluar(state: GameData, challenge: Challenge, now: number): GameResult {
  const elapsedMs = Math.max(0, now - (state.startedAt ?? now));
  const evaluation = validateSolution(challenge, state.placements, cardsById);
  return {
    evaluation,
    score: calculateScore(evaluation, elapsedMs, challenge.difficulty),
    errors: buildErrors(evaluation, cardsById),
    elapsedMs,
  };
}

/** Crea un store independiente. La aplicación usa `gameStore`; las pruebas, uno nuevo cada vez. */
export function createGameStore(): StoreApi<GameStore> {
  return createStore<GameStore>()((set, get) => ({
    ...initialGameState,

    selectDifficulty: (difficulty) => {
      if (get().status !== 'idle') return rechazo('not-idle');
      set({ difficulty });
      return OK;
    },

    startChallenge: (challengeId, now) => {
      const state = get();
      if (state.status !== 'idle') return rechazo('not-idle');
      const challenge = challengesById.get(challengeId);
      if (challenge === undefined) return rechazo('unknown-challenge');
      if (state.difficulty !== null && state.difficulty !== challenge.difficulty) {
        return rechazo('difficulty-mismatch');
      }
      set({
        ...initialGameState,
        status: 'playing',
        difficulty: challenge.difficulty,
        challengeId,
        startedAt: now,
      });
      return OK;
    },

    placeCard: (slotId, cardId) => {
      const resultado = colocar(get(), slotId, cardId);
      if (typeof resultado === 'string') return rechazo(resultado);
      set({ placements: resultado });
      return OK;
    },

    removeCard: (slotId) => {
      const { status, placements } = get();
      if (status !== 'playing') return rechazo('not-playing');
      if (placements[slotId] === undefined) return rechazo('empty-slot');
      set({ placements: sinEspacio(placements, slotId) });
      return OK;
    },

    validate: (now) => {
      const state = get();
      const challenge = challengeOf(state);
      if (state.status !== 'playing' || challenge === undefined) return rechazo('not-playing');
      set({ status: 'validated', finishedAt: now, result: evaluar(state, challenge, now) });
      return OK;
    },

    reset: () => set({ ...initialGameState }),
  }));
}

export const gameStore = createGameStore();

/** Hook de React sobre el store de la aplicación. */
export function useGameStore<T>(selector: (state: GameStore) => T): T {
  return useStore(gameStore, selector);
}

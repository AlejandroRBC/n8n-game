import { cardsById } from '../data/cards/index.ts';
import type { Card } from '../types/card.ts';
import { challengeOf, type GameData, type GameResult } from './gameStore.ts';

/** Solo se valida una vez, durante la partida. Una solución vacía también puede validarse. */
export function selectCanValidate(state: GameData): boolean {
  return state.status === 'playing' && challengeOf(state) !== undefined;
}

/**
 * Inventario: cartas disponibles del desafío que no están colocadas, en el orden del desafío.
 * Devuelve un arreglo nuevo en cada llamada: en React, memorizar o usar `useShallow`.
 */
export function selectAvailableCards(state: GameData): Card[] {
  const challenge = challengeOf(state);
  if (challenge === undefined) return [];
  const colocadas = new Set(Object.values(state.placements));
  return challenge.availableCardIds
    .filter((id) => !colocadas.has(id))
    .flatMap((id) => cardsById.get(id) ?? []);
}

/** Resultado final; `null` hasta validar. */
export function selectResult(state: GameData): GameResult | null {
  return state.status === 'validated' ? state.result : null;
}

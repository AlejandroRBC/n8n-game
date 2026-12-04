import type { Card } from '../../types/card.ts';
import { actionCards } from './actions.ts';
import { conditionCards } from './conditions.ts';
import { processingCards } from './processing.ts';
import { triggerCards } from './triggers.ts';

// Las cartas de resultado se añaden en el paso 8.
export const cards: Card[] = [
  ...triggerCards,
  ...actionCards,
  ...conditionCards,
  ...processingCards,
];

export const cardsById: ReadonlyMap<string, Card> = new Map(cards.map((card) => [card.id, card]));

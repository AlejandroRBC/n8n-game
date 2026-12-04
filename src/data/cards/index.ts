import type { Card } from '../../types/card.ts';
import { actionCards } from './actions.ts';
import { conditionCards } from './conditions.ts';
import { processingCards } from './processing.ts';
import { resultCards } from './results.ts';
import { triggerCards } from './triggers.ts';

export const cards: Card[] = [
  ...triggerCards,
  ...actionCards,
  ...conditionCards,
  ...processingCards,
  ...resultCards,
];

export const cardsById: ReadonlyMap<string, Card> = new Map(cards.map((card) => [card.id, card]));

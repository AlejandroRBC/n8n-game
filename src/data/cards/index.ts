import type { Card } from '../../types/card.ts';
import { actionCards } from './actions.ts';
import { triggerCards } from './triggers.ts';

// Las categorías condición, procesamiento y resultado se añaden en el paso 7.
export const cards: Card[] = [...triggerCards, ...actionCards];

export const cardsById: ReadonlyMap<string, Card> = new Map(cards.map((card) => [card.id, card]));

import type { Slot } from '../../src/types/board.ts';
import type { Card, Category } from '../../src/types/card.ts';
import type { Challenge } from '../../src/types/challenge.ts';

// Desafío sintético: trigger → A → (verdadero: B | falso: C). Admite dos triggers válidos.
function carta(id: string, category: Category): Card {
  return {
    id,
    name: id,
    icon: 'Box',
    category,
    description: '',
    workflowRole: '',
    n8nEquivalence: '',
  };
}

export function espacio(id: string, allowedCategory: Category, connectsTo: string[]): Slot {
  return { id, allowedCategory, required: true, position: { row: 0, col: 0 }, connectsTo };
}

export const cartas = new Map(
  [
    carta('t1', 'trigger'),
    carta('t2', 'trigger'),
    carta('a', 'action'),
    carta('b', 'action'),
    carta('c', 'action'),
    carta('x', 'action'),
    carta('tz', 'trigger'),
  ].map((c) => [c.id, c]),
);

export const desafio: Challenge = {
  id: 'sintetico',
  difficulty: 'hard',
  title: '',
  situation: '',
  objective: '',
  requirements: [],
  slots: [
    espacio('s0', 'trigger', ['s1']),
    espacio('s1', 'action', ['s2', 's3']),
    espacio('s2', 'action', []),
    espacio('s3', 'action', []),
  ],
  availableCardIds: ['t1', 't2', 'a', 'b', 'c', 'x'],
  distractorCardIds: ['x'],
  evaluation: {
    requirements: [
      {
        id: 'rt',
        kind: 'trigger',
        description: 'trigger',
        acceptedCardIds: ['t1', 't2'],
        failureMessage: 'ft',
      },
      { id: 'ra', kind: 'action', description: 'a', acceptedCardIds: ['a'], failureMessage: 'fa' },
      { id: 'rb', kind: 'action', description: 'b', acceptedCardIds: ['b'], failureMessage: 'fb' },
      {
        id: 'ro',
        kind: 'order',
        description: 'a antes que b',
        beforeCardIds: ['a'],
        afterCardIds: ['b'],
        failureMessage: 'fo',
      },
    ],
  },
  referenceSolution: { s0: 't1', s1: 'a', s2: 'b' },
  explanation: '',
};

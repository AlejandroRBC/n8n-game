import type { Slot } from '../../src/types/board.ts';
import type { Card, Category } from '../../src/types/card.ts';
import type { Challenge } from '../../src/types/challenge.ts';

// Desafío sintético: trigger → A → (verdadero: B | falso: C). Admite dos triggers válidos.
export function carta(id: string, category: Category): Card {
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

// Sintético con dos caminos completos:
// s0 (trigger) → s1 (condición) ─Sí→ s2 (acción) → s4 (resultado) → s6 (resultado)
//                               └No→ s3 (acción) → s5 (resultado)
export const cartasRamas = new Map(
  [
    carta('t', 'trigger'),
    carta('k1', 'condition'),
    carta('k2', 'condition'),
    carta('a', 'action'),
    carta('ok', 'result'),
    carta('no', 'result'),
  ].map((c) => [c.id, c]),
);

export const condicionRamas: Slot = {
  ...espacio('s1', 'condition', ['s2', 's3']),
  connectionCondition: { s2: 'verdadero', s3: 'falso' },
};

export const desafioRamas: Challenge = {
  id: 'ramas',
  difficulty: 'hard',
  title: '',
  situation: '',
  objective: '',
  requirements: [],
  slots: [
    espacio('s0', 'trigger', ['s1']),
    condicionRamas,
    espacio('s2', 'action', ['s4']),
    espacio('s3', 'action', ['s5']),
    espacio('s4', 'result', ['s6']),
    espacio('s5', 'result', []),
    espacio('s6', 'result', []),
  ],
  availableCardIds: [...cartas.keys()],
  distractorCardIds: [],
  evaluation: {
    requirements: [
      {
        id: 'rk',
        kind: 'condition',
        description: 'condición',
        acceptedCardIds: ['k1', 'k2'],
        failureMessage: 'fk',
      },
      {
        id: 'ra',
        kind: 'action',
        description: 'a',
        acceptedCardIds: ['a'],
        failureMessage: 'fa',
      },
      {
        id: 'rama-a',
        kind: 'rama',
        description: 'a en el camino Sí.',
        conditionCardIds: ['k1', 'k2'],
        branch: 'verdadero',
        acceptedCardIds: ['a'],
        failureMessage: 'frama',
      },
      {
        id: 'res-ok',
        kind: 'resultado',
        description: 'ok al final del camino Sí.',
        conditionCardIds: ['k1', 'k2'],
        branch: 'verdadero',
        acceptedCardIds: ['ok'],
        failureMessage: 'fok',
      },
      {
        id: 'res-no',
        kind: 'resultado',
        description: 'no al final del camino No.',
        conditionCardIds: ['k1', 'k2'],
        branch: 'falso',
        acceptedCardIds: ['no'],
        failureMessage: 'fno',
      },
    ],
  },
  referenceSolution: { s0: 't', s1: 'k1', s2: 'a', s5: 'no', s6: 'ok' },
  explanation: '',
};

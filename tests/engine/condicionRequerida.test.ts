import { describe, expect, it } from 'vitest';
import { validateSolution } from '../../src/engine/validateSolution.ts';
import type { Card } from '../../src/types/card.ts';
import type { Challenge } from '../../src/types/challenge.ts';
import { cartas, desafio as base, espacio } from './desafioSintetico.ts';

// Desafío sintético lineal: trigger → condición → acción. La condición admite k1 o k2.
const cartasConCondicion = new Map<string, Card>([
  ...cartas,
  ...['k1', 'k2', 'k3'].map((id): [string, Card] => [
    id,
    { ...(cartas.get('a') as Card), id, category: 'condition' },
  ]),
]);

const desafio: Challenge = {
  ...base,
  slots: [
    espacio('s0', 'trigger', ['s1']),
    espacio('s1', 'condition', ['s2']),
    espacio('s2', 'action', []),
  ],
  availableCardIds: ['t1', 'k1', 'k2', 'k3', 'a'],
  distractorCardIds: ['k3'],
  evaluation: {
    requirements: [
      {
        id: 'rk',
        kind: 'condition',
        description: 'condición',
        acceptedCardIds: ['k1', 'k2'],
        failureMessage: 'fk',
      },
    ],
  },
  referenceSolution: { s0: 't1', s1: 'k1', s2: 'a' },
};

function resultado(colocaciones: Record<string, string>, challenge = desafio) {
  const r = validateSolution(challenge, colocaciones, cartasConCondicion).requirements[0];
  if (r === undefined) throw new Error('sin requisito');
  return r;
}

describe('condicion_requerida', () => {
  it('cumplida: una carta aceptada después de un espacio anterior', () => {
    const r = resultado({ s0: 't1', s1: 'k1', s2: 'a' });
    expect(r).toMatchObject({ kind: 'condition', met: true, slotIds: ['s1'] });
  });

  it('alternativa válida: otra carta de la lista también la cumple', () => {
    expect(resultado({ s0: 't1', s1: 'k2', s2: 'a' }).met).toBe(true);
  });

  it('no cumplida sin carta: missing-card, failureMessage y el espacio de referencia', () => {
    expect(resultado({ s0: 't1', s2: 'a' })).toMatchObject({
      met: false,
      failureReason: 'missing-card',
      failureMessage: 'fk',
      slotIds: ['s1'],
    });
  });

  it('no cumplida con una condición que no está en la lista', () => {
    expect(resultado({ s0: 't1', s1: 'k3', s2: 'a' })).toMatchObject({
      met: false,
      failureReason: 'missing-card',
    });
  });

  it('no cumplida si la condición inicia el flujo: wrong-order y el espacio del jugador', () => {
    const condicionAlInicio: Challenge = {
      ...desafio,
      slots: [espacio('s1', 'condition', ['s2']), espacio('s2', 'action', [])],
    };
    expect(resultado({ s1: 'k1', s2: 'a' }, condicionAlInicio)).toMatchObject({
      met: false,
      failureReason: 'wrong-order',
      slotIds: ['s1'],
    });
  });

  it('no depende de que el espacio anterior esté ocupado (eso lo evalúa un requisito de orden)', () => {
    expect(resultado({ s1: 'k1' }).met).toBe(true);
  });
});

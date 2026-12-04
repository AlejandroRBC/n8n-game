import { describe, expect, it } from 'vitest';
import { canPlaceCard, isCategoryCompatible } from '../../src/engine/compatibility.ts';
import {
  buildErrors,
  findDuplicatedPlacements,
  findUnnecessaryCards,
} from '../../src/engine/errors.ts';
import type { EvaluationResult, RequirementResult } from '../../src/engine/evaluationTypes.ts';
import { calculateScore, timeFactor } from '../../src/engine/scoring.ts';
import { scoringConfig } from '../../src/engine/scoring.config.ts';
import { validateSolution } from '../../src/engine/validateSolution.ts';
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

function espacio(id: string, allowedCategory: Category, connectsTo: string[]): Slot {
  return { id, allowedCategory, required: true, position: { row: 0, col: 0 }, connectsTo };
}

const cartas = new Map(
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

const desafio: Challenge = {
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

describe('compatibility', () => {
  const slotAccion = espacio('s', 'action', []);
  const a = cartas.get('a') as Card;

  it('acepta una carta de la categoría del espacio que no está colocada', () => {
    expect(canPlaceCard(slotAccion, a, [])).toBe(true);
    expect(canPlaceCard(slotAccion, a, new Set(['b']))).toBe(true);
  });

  it('rechaza una categoría distinta', () => {
    expect(isCategoryCompatible(slotAccion, cartas.get('t1') as Card)).toBe(false);
    expect(canPlaceCard(slotAccion, cartas.get('t1') as Card, [])).toBe(false);
  });

  it('rechaza una carta ya colocada (array o Set)', () => {
    expect(canPlaceCard(slotAccion, a, ['a'])).toBe(false);
    expect(canPlaceCard(slotAccion, a, new Set(['a']))).toBe(false);
  });
});

describe('validateSolution', () => {
  it('acepta una solución alternativa válida (otro trigger, otra rama)', () => {
    const r = validateSolution(desafio, { s0: 't2', s1: 'a', s3: 'b' }, cartas);
    expect(r.isCorrect).toBe(true);
  });

  it('evalúa el orden por el grafo, no por la posición: ramas hermanas no están ordenadas', () => {
    const r = validateSolution(desafio, { s0: 't1', s2: 'a', s3: 'b' }, cartas);
    expect(r.requirements.find((x) => x.requirementId === 'ro')?.failureReason).toBe('wrong-order');
  });

  it('distingue orden sin cartas de orden incorrecto', () => {
    const r = validateSolution(desafio, { s0: 't1', s1: 'a' }, cartas);
    expect(r.requirements.find((x) => x.requirementId === 'ro')?.failureReason).toBe(
      'missing-order-cards',
    );
  });

  it('tolera ciclos en el grafo de conexiones', () => {
    const ciclico = {
      ...desafio,
      slots: [
        espacio('s0', 'trigger', ['s1']),
        espacio('s1', 'action', ['s2']),
        espacio('s2', 'action', ['s1']),
      ],
    };
    const r = validateSolution(ciclico, { s0: 't1', s1: 'a', s2: 'b' }, cartas);
    expect(r.requirements.every((x) => x.met)).toBe(true);
  });

  it('ignora espacios ajenos al desafío y rechaza cartas inexistentes', () => {
    const r = validateSolution(desafio, { otro: 'a', s3: 'no-existe' }, cartas);
    expect(r.acceptedPlacements).toEqual({});
    expect(r.rejectedPlacements).toEqual([
      { slotId: 's3', cardId: 'no-existe', reason: 'unknown-card' },
    ]);
  });

  it('no modifica la solución recibida', () => {
    const solucion = { s0: 't1', s1: 'a', s2: 'a' };
    validateSolution(desafio, solucion, cartas);
    expect(solucion).toEqual({ s0: 't1', s1: 'a', s2: 'a' });
  });
});

describe('errors', () => {
  it('findDuplicatedPlacements conserva la primera aparición según el orden de los espacios', () => {
    expect(findDuplicatedPlacements(desafio, { s3: 'a', s1: 'a' })).toEqual([
      { slotId: 's3', cardId: 'a' },
    ]);
  });

  it('findUnnecessaryCards ignora triggers y cartas mencionadas por requisitos', () => {
    expect(findUnnecessaryCards(desafio, { s0: 'tz', s1: 'a', s3: 'x' }, cartas)).toEqual([
      { slotId: 's3', cardId: 'x' },
    ]);
  });

  it('usa failureMessage y un mensaje específico para el orden sin cartas', () => {
    const r = validateSolution(desafio, { s0: 't1', s1: 'a', s2: 'no-existe' }, cartas);
    const mensajes = buildErrors(r, cartas);
    expect(mensajes.find((e) => e.requirementId === 'rb')?.message).toBe('fb');
    expect(mensajes.find((e) => e.requirementId === 'ro')?.message).toContain('a antes que b');
    expect(mensajes.find((e) => e.kind === 'unknown-card')?.cardId).toBe('no-existe');
  });
});

describe('timeFactor', () => {
  const objetivo = 60_000;

  it('vale 1 hasta el objetivo, 0.5 a mitad del decaimiento y 0 al doble', () => {
    expect(timeFactor(0, objetivo, 2)).toBe(1);
    expect(timeFactor(objetivo, objetivo, 2)).toBe(1);
    expect(timeFactor(objetivo * 1.5, objetivo, 2)).toBe(0.5);
    expect(timeFactor(objetivo * 2, objetivo, 2)).toBe(0);
  });

  it('nunca es negativo ni mayor que 1', () => {
    for (let ms = -10_000; ms <= objetivo * 5; ms += 997) {
      const f = timeFactor(ms, objetivo, 2);
      expect(f).toBeGreaterThanOrEqual(0);
      expect(f).toBeLessThanOrEqual(1);
    }
  });

  it('decrece de forma monótona', () => {
    let anterior = 1;
    for (let ms = 0; ms <= objetivo * 3; ms += 1_000) {
      const f = timeFactor(ms, objetivo, 2);
      expect(f).toBeLessThanOrEqual(anterior);
      anterior = f;
    }
  });
});

describe('calculateScore', () => {
  function evaluacion(met: boolean[], kinds: RequirementResult['kind'][]): EvaluationResult {
    const requirements = kinds.map((kind, i) => ({
      requirementId: `r${i}`,
      kind,
      description: '',
      met: met[i] ?? false,
    }));
    return {
      requirements,
      acceptedPlacements: {},
      rejectedPlacements: [],
      unnecessaryCards: [],
      isCorrect: met.every(Boolean),
    };
  }

  it('reparte acciones y orden a partes iguales entre sus requisitos', () => {
    const r = calculateScore(
      evaluacion(
        [true, true, false, true, false],
        ['trigger', 'action', 'action', 'order', 'order'],
      ),
      0,
      'easy',
    );
    expect(r.breakdown).toMatchObject({ trigger: 20, actions: 20, order: 10 });
    expect(r.precision).toBe(50 / 80);
    expect(r.breakdown.speed).toBe(20 * (50 / 80));
  });

  it('resta 10 por carta innecesaria sin bajar de 0', () => {
    const base = evaluacion([true, false], ['action', 'action']);
    const una = { ...base, unnecessaryCards: [{ slotId: 's', cardId: 'x' }] };
    const tres = {
      ...base,
      unnecessaryCards: [1, 2, 3].map((n) => ({ slotId: `s${n}`, cardId: 'x' })),
    };
    expect(calculateScore(una, 0, 'easy').breakdown.actions).toBe(10);
    expect(calculateScore(tres, 0, 'easy').breakdown.actions).toBe(0);
  });

  it('una incorrecta casi perfecta y rapidísima no supera a una correcta lentísima', () => {
    // 8 acciones: fallar una deja precisión 0.9375; sin tope, 75 + 18.75 = 93.75 > 80.
    const kinds: RequirementResult['kind'][] = [
      'trigger',
      ...Array<'action'>(8).fill('action'),
      'order',
    ];
    const incorrecta = evaluacion(
      [true, true, true, true, true, true, true, true, false, true],
      kinds,
    );
    const correcta = evaluacion(
      kinds.map(() => true),
      kinds,
    );
    const rapida = calculateScore(incorrecta, 0, 'easy');
    const lenta = calculateScore(correcta, 10 * 60_000, 'easy');
    expect(lenta.total).toBe(80);
    expect(rapida.total).toBeLessThan(lenta.total);
    expect(rapida.total).toBe(
      rapida.breakdown.trigger +
        rapida.breakdown.actions +
        rapida.breakdown.order +
        rapida.breakdown.speed,
    );
  });

  it('usa los tiempos objetivo de cada dificultad', () => {
    const correcta = evaluacion([true], ['trigger']);
    expect(calculateScore(correcta, 90_000, 'medium').timeFactor).toBe(1);
    expect(calculateScore(correcta, 90_000, 'easy').timeFactor).toBe(0.5);
    expect(calculateScore(correcta, 240_000, 'hard', scoringConfig).timeFactor).toBe(0);
  });
});

import { describe, expect, it } from 'vitest';
import { buildErrors } from '../../src/engine/errors.ts';
import { buildReachability, esFinal, espaciosDeRama } from '../../src/engine/grafo.ts';
import { validateSolution } from '../../src/engine/validateSolution.ts';
import type { Placements, Slot } from '../../src/types/board.ts';
import type { Card, Category } from '../../src/types/card.ts';
import type { Challenge } from '../../src/types/challenge.ts';
import { espacio } from './desafioSintetico.ts';

// Sintético con dos caminos completos:
// s0 (trigger) → s1 (condición) ─Sí→ s2 (acción) → s4 (resultado) → s6 (resultado)
//                               └No→ s3 (acción) → s5 (resultado)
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

const cartas = new Map(
  [
    carta('t', 'trigger'),
    carta('k1', 'condition'),
    carta('k2', 'condition'),
    carta('a', 'action'),
    carta('ok', 'result'),
    carta('no', 'result'),
  ].map((c) => [c.id, c]),
);

const condicion: Slot = {
  ...espacio('s1', 'condition', ['s2', 's3']),
  connectionCondition: { s2: 'verdadero', s3: 'falso' },
};

const desafio: Challenge = {
  id: 'ramas',
  difficulty: 'hard',
  title: '',
  situation: '',
  objective: '',
  requirements: [],
  slots: [
    espacio('s0', 'trigger', ['s1']),
    condicion,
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

const REFERENCIA: Placements = desafio.referenceSolution;

/** La referencia sin las cartas de `slotIds`. */
function sin(...slotIds: string[]): Placements {
  return Object.fromEntries(Object.entries(REFERENCIA).filter(([id]) => !slotIds.includes(id)));
}

function evaluar(colocaciones: Placements) {
  const evaluacion = validateSolution(desafio, colocaciones, cartas);
  return { evaluacion, errores: buildErrors(evaluacion, cartas) };
}

function resultado(colocaciones: Placements, id: string) {
  return evaluar(colocaciones).evaluacion.requirements.find((r) => r.requirementId === id);
}

describe('grafo', () => {
  const alcance = buildReachability(desafio.slots);

  it('espaciosDeRama: el destino de la salida y todo lo alcanzable desde él', () => {
    expect([...espaciosDeRama(condicion, 'verdadero', alcance)].sort()).toEqual(['s2', 's4', 's6']);
    expect([...espaciosDeRama(condicion, 'falso', alcance)].sort()).toEqual(['s3', 's5']);
  });

  it('espaciosDeRama: vacío si el espacio no tiene esa salida o el destino no está en connectsTo', () => {
    expect(espaciosDeRama(espacio('s2', 'action', ['s4']), 'verdadero', alcance).size).toBe(0);
    const destinoAjeno: Slot = { ...condicion, connectsTo: ['s2'] };
    expect(espaciosDeRama(destinoAjeno, 'falso', alcance).size).toBe(0);
  });

  it('esFinal: solo los espacios sin espacio posterior', () => {
    expect(esFinal('s6', alcance)).toBe(true);
    expect(esFinal('s5', alcance)).toBe(true);
    expect(esFinal('s4', alcance)).toBe(false);
    expect(esFinal('s1', alcance)).toBe(false);
  });
});

describe('requisito rama', () => {
  it('cumplida: la carta está en la rama indicada', () => {
    expect(resultado(REFERENCIA, 'rama-a')).toMatchObject({ met: true, slotIds: ['s2'] });
  });

  it('alternativa válida: otra condición aceptada también abre la rama', () => {
    expect(resultado({ ...REFERENCIA, s1: 'k2' }, 'rama-a')?.met).toBe(true);
  });

  it('carta en la rama equivocada: wrong-branch y el espacio del jugador', () => {
    const sinA = sin('s2');
    expect(resultado({ ...sinA, s3: 'a' }, 'rama-a')).toMatchObject({
      met: false,
      failureReason: 'wrong-branch',
      failureMessage: 'frama',
      slotIds: ['s3'],
    });
  });

  it('no cumplida sin condición: no se puede comprobar y queda bloqueada por la condición', () => {
    const sinCondicion = sin('s1');
    expect(resultado(sinCondicion, 'rama-a')).toMatchObject({
      met: false,
      failureReason: 'missing-order-cards',
      blockedBy: ['rk'],
    });
  });

  it('no cumplida sin la carta: bloqueada por el requisito de contenido que la pide', () => {
    const sinA = sin('s2');
    expect(resultado(sinA, 'rama-a')).toMatchObject({
      failureReason: 'missing-order-cards',
      blockedBy: ['ra'],
    });
  });
});

describe('requisito resultado', () => {
  it('al final de su rama: cumplido', () => {
    expect(resultado(REFERENCIA, 'res-ok')?.met).toBe(true);
    expect(resultado(REFERENCIA, 'res-no')?.met).toBe(true);
  });

  it('en su rama pero no al final: not-at-branch-end', () => {
    const sinOk = sin('s6');
    expect(resultado({ ...sinOk, s4: 'ok' }, 'res-ok')).toMatchObject({
      met: false,
      failureReason: 'not-at-branch-end',
      slotIds: ['s4'],
    });
  });

  it('al final pero de la otra rama: wrong-branch', () => {
    expect(resultado({ ...REFERENCIA, s5: 'ok', s6: 'no' }, 'res-ok')).toMatchObject({
      met: false,
      failureReason: 'wrong-branch',
    });
  });

  it('sin la carta y sin otro requisito que la pida: el error es del propio resultado', () => {
    const sinOk = sin('s6');
    const { evaluacion, errores } = evaluar(sinOk);
    expect(evaluacion.requirements.find((r) => r.requirementId === 'res-ok')).toMatchObject({
      failureReason: 'missing-card',
      slotIds: ['s6'],
    });
    expect(errores.map((e) => e.message)).toEqual(['fok']);
  });
});

describe('cascada de ramas y resultados', () => {
  it('sin condición: un único error, el de la condición, que agrupa la rama y los resultados', () => {
    const sinCondicion = sin('s1');
    const { errores } = evaluar(sinCondicion);
    expect(errores).toHaveLength(1);
    expect(errores[0]).toMatchObject({
      requirementId: 'rk',
      groupedRequirementIds: ['rama-a', 'res-ok', 'res-no'],
    });
    expect(errores[0]?.message.startsWith('fk ')).toBe(true);
  });

  it('sin la acción: su error agrupa la rama que depende de ella', () => {
    const sinA = sin('s2');
    const { errores } = evaluar(sinA);
    expect(errores).toHaveLength(1);
    expect(errores[0]).toMatchObject({ requirementId: 'ra', groupedRequirementIds: ['rama-a'] });
  });

  it('una rama equivocada con todas las cartas no se oculta', () => {
    const sinA = sin('s2');
    const { errores } = evaluar({ ...sinA, s3: 'a' });
    expect(errores.map((e) => e.requirementId)).toEqual(['rama-a']);
    expect(errores[0]?.message).toBe('frama');
  });

  it('sin condición y sin un resultado: el resultado conserva su propio error', () => {
    const parcial = sin('s1', 's6');
    const { errores } = evaluar(parcial);
    expect(errores.map((e) => e.requirementId)).toEqual(['rk', 'res-ok']);
    expect(errores[0]?.groupedRequirementIds).toEqual(['rama-a', 'res-no']);
  });
});

describe('resultados cruzados entre ramas', () => {
  it('resultado en la rama equivocada sin carta intercambiable: conserva su error propio', () => {
    // Variante: el camino No tiene dos finales posibles (s5 → s7); «no» está bien al final (s7).
    const variante: Challenge = {
      ...desafio,
      slots: desafio.slots.flatMap((slot) =>
        slot.id === 's5' ? [{ ...slot, connectsTo: ['s7'] }, espacio('s7', 'result', [])] : [slot],
      ),
    };
    const colocaciones = { s0: 't', s1: 'k1', s2: 'a', s5: 'ok', s7: 'no' };
    const evaluacion = validateSolution(variante, colocaciones, cartas);
    const errores = buildErrors(evaluacion, cartas);
    expect(evaluacion.requirements.find((r) => r.requirementId === 'res-ok')).toMatchObject({
      failureReason: 'wrong-branch',
    });
    expect(evaluacion.requirements.some((r) => r.crossedWith !== undefined)).toBe(false);
    expect(errores).toEqual([
      { kind: 'requirement', message: 'fok', requirementId: 'res-ok', slotIds: ['s5'] },
    ]);
  });
});

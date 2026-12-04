import { describe, expect, it } from 'vitest';
import {
  cartasAusentes,
  cartasDeLasQueDepende,
  conOrdenes,
  marcarDependencias,
  ordenesAgrupados,
  requisitosQueLoBloquean,
  slotsHolding,
} from '../../src/engine/cascada.ts';
import type {
  EvaluationResult,
  FailureReason,
  RequirementResult,
} from '../../src/engine/evaluationTypes.ts';
import type { Placements } from '../../src/types/board.ts';
import type {
  BranchRequirement,
  Challenge,
  OrderRequirement,
  ResultRequirement,
} from '../../src/types/challenge.ts';
import { desafio as sintetico } from './desafioSintetico.ts';

// Requisitos del sintético: rt (t1|t2), ra (a), rb (b), ro (a antes que b).
// Se añade rc (c antes que b): ningún requisito de carta pide c.
const rc: OrderRequirement = {
  id: 'rc',
  kind: 'order',
  description: 'c antes que b.',
  beforeCardIds: ['c'],
  afterCardIds: ['b'],
  failureMessage: 'fc',
};
const desafio: Challenge = {
  ...sintetico,
  evaluation: { requirements: [...sintetico.evaluation.requirements, rc] },
};

function orden(id: string): OrderRequirement {
  const r = desafio.evaluation.requirements.find((x) => x.id === id);
  if (r?.kind !== 'order') throw new Error(`${id} no es un orden`);
  return r;
}

/** Resultado de requisito sintético; `fallo` undefined = cumplido. */
function resultado(
  id: string,
  kind: RequirementResult['kind'],
  fallo?: FailureReason,
  blockedBy?: string[],
): RequirementResult {
  return {
    requirementId: id,
    kind,
    description: `${id}.`,
    met: fallo === undefined,
    ...(fallo === undefined ? {} : { failureReason: fallo }),
    slotIds: [],
    ...(blockedBy === undefined ? {} : { blockedBy }),
  };
}

function evaluacion(requirements: RequirementResult[]): EvaluationResult {
  return {
    requirements,
    acceptedPlacements: {},
    rejectedPlacements: [],
    unnecessaryCards: [],
    isCorrect: false,
  };
}

/** Resultados en el orden de `desafio.evaluation.requirements`, aún sin `blockedBy`. */
function resultadosSinMarcar(fallos: Record<string, FailureReason>): RequirementResult[] {
  return desafio.evaluation.requirements.map((r) => resultado(r.id, r.kind, fallos[r.id]));
}

const rama: BranchRequirement = {
  id: 'rama-b',
  kind: 'rama',
  description: 'b en el camino Sí.',
  conditionCardIds: ['k1', 'k2'],
  branch: 'verdadero',
  acceptedCardIds: ['b'],
  failureMessage: 'frama',
};
const final: ResultRequirement = { ...rama, id: 'res-b', kind: 'resultado' };

describe('cartasDeLasQueDepende', () => {
  it('orden: [antes, después]; rama y resultado: [condiciones, cartas aceptadas]', () => {
    expect(cartasDeLasQueDepende(orden('ro'))).toEqual([['a'], ['b']]);
    expect(cartasDeLasQueDepende(rama)).toEqual([['k1', 'k2'], ['b']]);
    expect(cartasDeLasQueDepende(final)).toEqual([['k1', 'k2'], ['b']]);
  });

  it('contenido y condición no dependen de otras cartas', () => {
    for (const r of desafio.evaluation.requirements.filter((x) => x.kind !== 'order')) {
      expect(cartasDeLasQueDepende(r)).toBeNull();
    }
  });
});

describe('cartasAusentes', () => {
  it('devuelve las cartas de los grupos sin ninguna carta colocada', () => {
    expect(cartasAusentes(rama, { s1: 'b' })).toEqual(['k1', 'k2']);
    expect(cartasAusentes(rama, { s1: 'k2' })).toEqual(['b']);
    expect(cartasAusentes(rama, { s0: 'k1', s1: 'b' })).toEqual([]);
    expect(cartasAusentes(orden('ro'), {})).toEqual(['a', 'b']);
  });

  it('vacío para requisitos que no dependen de otras cartas', () => {
    const contenido = desafio.evaluation.requirements.find((x) => x.id === 'ra');
    if (contenido === undefined) throw new Error('falta ra');
    expect(cartasAusentes(contenido, {})).toEqual([]);
  });
});

describe('slotsHolding', () => {
  const colocaciones: Placements = { s0: 't1', s1: 'a', s2: 'b' };

  it('devuelve los espacios donde está alguna de las cartas indicadas', () => {
    expect(slotsHolding(colocaciones, ['a'])).toEqual(['s1']);
    expect(slotsHolding(colocaciones, ['b', 't1', 'zz'])).toEqual(['s0', 's2']);
  });

  it('devuelve vacío si ninguna está colocada', () => {
    expect(slotsHolding(colocaciones, ['c', 'x'])).toEqual([]);
    expect(slotsHolding({}, ['a'])).toEqual([]);
    expect(slotsHolding(colocaciones, [])).toEqual([]);
  });
});

describe('requisitosQueLoBloquean', () => {
  it('devuelve solo requisitos de carta no cumplidos que piden una carta ausente', () => {
    // Falta b: rb está sin carta. ra está en sinCarta pero a está colocada, así que no bloquea.
    const bloqueantes = requisitosQueLoBloquean(
      desafio,
      orden('ro'),
      { s0: 't1', s1: 'a' },
      new Set(['ra', 'rb']),
    );
    expect(bloqueantes).toEqual(['rb']);
  });

  it('ignora requisitos que piden la carta ausente pero no están en sinCarta', () => {
    expect(requisitosQueLoBloquean(desafio, orden('ro'), { s0: 't1', s1: 'a' }, new Set())).toEqual(
      [],
    );
  });

  it('una rama sin su condición queda bloqueada por el requisito que pide la condición', () => {
    const conCondicion: Challenge = {
      ...desafio,
      evaluation: {
        requirements: [
          {
            id: 'rk',
            kind: 'condition',
            description: 'k',
            acceptedCardIds: ['k1', 'k2'],
            failureMessage: 'fk',
          },
          rama,
        ],
      },
    };
    expect(requisitosQueLoBloquean(conCondicion, rama, { s1: 'b' }, new Set(['rk']))).toEqual([
      'rk',
    ]);
  });

  it('un requisito nunca se bloquea a sí mismo', () => {
    const soloRama: Challenge = { ...desafio, evaluation: { requirements: [rama] } };
    expect(requisitosQueLoBloquean(soloRama, rama, {}, new Set(['rama-b']))).toEqual([]);
  });

  it('nunca devuelve requisitos de orden', () => {
    const bloqueantes = requisitosQueLoBloquean(
      desafio,
      orden('ro'),
      {},
      new Set(['ra', 'rb', 'ro', 'rc']),
    );
    expect(bloqueantes).toEqual(['ra', 'rb']);
  });
});

describe('marcarDependencias', () => {
  it('rellena blockedBy solo en los órdenes no comprobables', () => {
    // Falta b: ro y rc no se pueden comprobar; ro depende de rb, rc también (b es su "después").
    const resultados = resultadosSinMarcar({
      rb: 'missing-card',
      ro: 'missing-order-cards',
      rc: 'missing-order-cards',
    });
    const marcados = marcarDependencias(desafio, resultados, { s0: 't1', s1: 'a' });
    const porId = new Map(marcados.map((r) => [r.requirementId, r.blockedBy]));
    expect(porId.get('ro')).toEqual(['rb']);
    expect(porId.get('rc')).toEqual(['rb']);
    for (const id of ['rt', 'ra', 'rb']) expect(porId.get(id)).toBeUndefined();
  });

  it('no marca un orden incorrecto con todas sus cartas (wrong-order)', () => {
    const resultados = resultadosSinMarcar({ ro: 'wrong-order', rc: 'missing-order-cards' });
    const marcados = marcarDependencias(desafio, resultados, { s0: 't1', s1: 'b', s2: 'a' });
    expect(marcados.find((r) => r.requirementId === 'ro')?.blockedBy).toBeUndefined();
  });

  it('no toca met ni failureReason, y no modifica los resultados recibidos', () => {
    const resultados = resultadosSinMarcar({
      rb: 'missing-card',
      ro: 'missing-order-cards',
      rc: 'missing-order-cards',
    });
    const copia = structuredClone(resultados);
    const marcados = marcarDependencias(desafio, resultados, { s0: 't1', s1: 'a' });
    expect(marcados.map(({ met, failureReason }) => ({ met, failureReason }))).toEqual(
      copia.map(({ met, failureReason }) => ({ met, failureReason })),
    );
    expect(resultados).toEqual(copia);
  });

  it('un orden sin requisito de carta que lo bloquee queda sin blockedBy', () => {
    // Falta c (ningún requisito de carta la pide); b está colocada.
    const resultados = resultadosSinMarcar({ rc: 'missing-order-cards' });
    const marcados = marcarDependencias(desafio, resultados, { s0: 't1', s1: 'a', s2: 'b' });
    expect(marcados.find((r) => r.requirementId === 'rc')?.blockedBy).toBeUndefined();
  });

  it('dos cartas que faltan para el mismo orden: blockedBy en el orden de la lista', () => {
    const resultados = resultadosSinMarcar({
      ra: 'missing-card',
      rb: 'missing-card',
      ro: 'missing-order-cards',
    });
    const marcados = marcarDependencias(desafio, resultados, { s0: 't1' });
    expect(marcados.find((r) => r.requirementId === 'ro')?.blockedBy).toEqual(['ra', 'rb']);
  });
});

describe('ordenesAgrupados', () => {
  it('agrupa un orden bloqueado en el requisito de la carta que falta', () => {
    const ro = resultado('ro', 'order', 'missing-order-cards', ['rb']);
    const grupos = ordenesAgrupados(evaluacion([resultado('rb', 'action', 'missing-card'), ro]));
    expect([...grupos]).toEqual([['rb', [ro]]]);
  });

  it('no agrupa un orden con todas sus cartas presentes', () => {
    const grupos = ordenesAgrupados(
      evaluacion([resultado('rb', 'action'), resultado('ro', 'order', 'wrong-order')]),
    );
    expect(grupos.size).toBe(0);
  });

  it('no agrupa un orden sin requisito de carta que lo bloquee', () => {
    const grupos = ordenesAgrupados(evaluacion([resultado('rc', 'order', 'missing-order-cards')]));
    expect(grupos.size).toBe(0);
  });

  it('dos cartas que faltan para el mismo orden: va al primer requisito de la lista', () => {
    const ro = resultado('ro', 'order', 'missing-order-cards', ['ra', 'rb']);
    const lista = [
      resultado('ra', 'action', 'missing-card'),
      resultado('rb', 'action', 'missing-card'),
      ro,
    ];
    const grupos = ordenesAgrupados(evaluacion(lista));
    expect([...grupos]).toEqual([['ra', [ro]]]);
    // Determinista: mismas entradas, mismo resultado.
    expect([...ordenesAgrupados(evaluacion(lista))]).toEqual([...grupos]);
  });

  it('de extremo a extremo: marcarDependencias + ordenesAgrupados con dos cartas ausentes', () => {
    const marcados = marcarDependencias(
      desafio,
      resultadosSinMarcar({ ra: 'missing-card', rb: 'missing-card', ro: 'missing-order-cards' }),
      { s0: 't1' },
    );
    const grupos = ordenesAgrupados(evaluacion(marcados));
    expect([...grupos.keys()]).toEqual(['ra']);
    expect(grupos.get('ra')?.map((r) => r.requirementId)).toEqual(['ro']);
  });
});

describe('conOrdenes', () => {
  it('sin órdenes bloqueados devuelve el mensaje tal cual', () => {
    expect(conOrdenes('Falta b.', [])).toBe('Falta b.');
  });

  it('con órdenes bloqueados añade sus descripciones tras el mensaje', () => {
    const ordenes = [
      resultado('ro', 'order', 'missing-order-cards', ['rb']),
      resultado('rc', 'order', 'missing-order-cards', ['rb']),
    ];
    expect(conOrdenes('Falta b.', ordenes)).toBe(
      'Falta b. Sin esa carta tampoco se pudo comprobar: «ro» y «rc».',
    );
  });

  it('con tres o más órdenes enumera con comas y una «y» final', () => {
    const ordenes = ['r1', 'r2', 'r3'].map((id) => resultado(id, 'order', 'missing-order-cards'));
    expect(conOrdenes('Falta b.', ordenes)).toBe(
      'Falta b. Sin esa carta tampoco se pudo comprobar: «r1», «r2» y «r3».',
    );
  });
});

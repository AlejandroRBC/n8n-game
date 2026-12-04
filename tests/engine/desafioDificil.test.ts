import { describe, expect, it } from 'vitest';
import { cardsById } from '../../src/data/cards/index.ts';
import { evaluacionBecas as desafio } from '../../src/data/challenges/hard/evaluacion-becas.ts';
import { buildErrors } from '../../src/engine/errors.ts';
import { calculateScore } from '../../src/engine/scoring.ts';
import { scoringConfig } from '../../src/engine/scoring.config.ts';
import { validateSolution } from '../../src/engine/validateSolution.ts';
import type { Placements } from '../../src/types/board.ts';
import * as escenario from './escenarios.ts';

const OBJETIVO = scoringConfig.targetTimeMs.hard;
const REFERENCIA = desafio.referenceSolution;

function evaluar(solucion: Placements, elapsedMs = OBJETIVO) {
  const evaluation = validateSolution(desafio, solucion, cardsById);
  return {
    evaluation,
    score: calculateScore(evaluation, elapsedMs, desafio.difficulty),
    errores: buildErrors(evaluation, cardsById),
  };
}

function mensajeDe(requirementId: string): string {
  const r = desafio.evaluation.requirements.find((x) => x.id === requirementId);
  if (r === undefined) throw new Error(`no existe ${requirementId}`);
  return r.failureMessage;
}

/** La referencia sin las cartas de `slotIds`. */
function sin(...slotIds: string[]): Placements {
  return Object.fromEntries(Object.entries(REFERENCIA).filter(([id]) => !slotIds.includes(id)));
}

const RAMAS_Y_RESULTADOS = [
  'req-branch-save-true',
  'req-result-completed-true',
  'req-result-rejected-false',
];

describe('evaluación de becas (difícil)', () => {
  it.each(['condition-verify-info', 'condition-request-complete'])(
    'correcta con %s: 100 puntos y sin errores',
    (condicion) => {
      const { evaluation, score, errores } = evaluar({ ...REFERENCIA, 'slot-check': condicion });
      expect(evaluation.isCorrect).toBe(true);
      expect(score.breakdown).toEqual({ trigger: 20, actions: 40, order: 20, speed: 20 });
      expect(score.total).toBe(100);
      expect(errores).toEqual([]);
    },
  );

  it('sin condición: un único error (R2) que agrupa la rama y los dos resultados', () => {
    const { evaluation, errores } = evaluar(sin('slot-check'));
    const incumplidos = evaluation.requirements.filter((r) => !r.met).map((r) => r.requirementId);
    expect(incumplidos).toEqual(['req-condition-check', ...RAMAS_Y_RESULTADOS]);
    expect(errores).toHaveLength(1);
    expect(errores[0]).toMatchObject({
      kind: 'requirement',
      requirementId: 'req-condition-check',
      slotIds: ['slot-check'],
      groupedRequirementIds: RAMAS_Y_RESULTADOS,
    });
    expect(errores[0]?.message.startsWith(mensajeDe('req-condition-check'))).toBe(true);
  });

  it('sin condición: desglose 20 + 40 + 0 + 15 = 75', () => {
    const { score } = evaluar(sin('slot-check'));
    // Orden y lógica: R2, R4, R5 y R6 (5 cada uno), todos sin cumplir.
    expect(score.breakdown).toEqual({ trigger: 20, actions: 40, order: 0, speed: 15 });
    expect(score.precision).toBe(60 / 80);
    expect(score.total).toBe(75);
  });

  it('sin Guardar información: un único error (R3) que agrupa la rama', () => {
    const { errores } = evaluar(sin('slot-eval'));
    expect(errores).toHaveLength(1);
    expect(errores[0]).toMatchObject({
      requirementId: 'req-save-info',
      groupedRequirementIds: ['req-branch-save-true'],
    });
  });

  it('Consultar una API en lugar de Guardar: sustitución que agrupa la rama', () => {
    const { errores } = evaluar({ ...REFERENCIA, 'slot-eval': 'action-query-api' });
    expect(errores).toEqual([
      expect.objectContaining({
        kind: 'substitution',
        requirementId: 'req-save-info',
        cardId: 'action-query-api',
        groupedRequirementIds: ['req-branch-save-true'],
      }),
    ]);
  });

  it('es reproducible: mismas entradas, mismo resultado', () => {
    const muestra = escenario.todasLasSoluciones(desafio).filter((_, i) => i % 97 === 0);
    for (const solucion of muestra) {
      expect(evaluar(solucion, 150_000)).toEqual(evaluar(solucion, 150_000));
    }
  });

  it('propiedad: ninguna solución incorrecta supera a una correcta, aunque sea más rápida', () => {
    let peorCorrecta = Infinity;
    let mejorIncorrecta = -Infinity;
    for (const solucion of escenario.todasLasSoluciones(desafio)) {
      const { evaluation, score } = evaluar(solucion, 0);
      if (evaluation.isCorrect) {
        peorCorrecta = Math.min(peorCorrecta, evaluar(solucion, OBJETIVO * 10).score.total);
      } else {
        mejorIncorrecta = Math.max(mejorIncorrecta, score.total);
      }
    }
    expect(peorCorrecta).toBe(80);
    expect(mejorIncorrecta).toBeLessThan(peorCorrecta);
  });
});

describe('resultados cruzados entre ramas (becas)', () => {
  const R5 = 'req-result-completed-true';
  const R6 = 'req-result-rejected-false';

  it('intercambio de los dos finales: un único error de intercambio y 79 puntos', () => {
    const { evaluation, errores, score } = evaluar(
      {
        ...REFERENCIA,
        'slot-si': 'result-request-rejected',
        'slot-no': 'result-record-completed',
      },
      0,
    );
    expect(errores).toEqual([
      {
        kind: 'swap',
        message: `${mensajeDe(R5)} Están cruzados: Registro completado debe ir en Final del camino Sí y viceversa.`,
        requirementId: R5,
        slotIds: ['slot-no', 'slot-si'],
        groupedRequirementIds: [R6],
      },
    ]);
    // Los dos siguen sin cumplirse: la puntuación no cambia.
    expect(evaluation.requirements.filter((r) => !r.met).map((r) => r.requirementId)).toEqual([
      R5,
      R6,
    ]);
    expect(score.breakdown).toEqual({ trigger: 20, actions: 40, order: 10, speed: 9 });
    expect(score.total).toBe(79);
  });

  it('Registro completado en la rama No y falta Solicitud rechazada: una única sustitución', () => {
    const { errores, score } = evaluar(
      { ...sin('slot-si'), 'slot-no': 'result-record-completed' },
      0,
    );
    expect(errores).toEqual([
      expect.objectContaining({
        kind: 'substitution',
        requirementId: R6,
        slotId: 'slot-no',
        cardId: 'result-record-completed',
        groupedRequirementIds: [R5],
      }),
    ]);
    expect(errores[0]?.message).toContain(mensajeDe(R6));
    expect(score.total).toBe(79);
  });
});

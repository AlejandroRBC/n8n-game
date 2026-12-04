import { describe, expect, it } from 'vitest';
import type { EvaluationResult, RequirementResult } from '../../src/engine/evaluationTypes.ts';
import {
  calculateScore,
  incorrectSolutionCap,
  minimumCorrectScore,
  timeFactor,
  type ScoreResult,
} from '../../src/engine/scoring.ts';
import { scoringConfig, type ScoringConfig } from '../../src/engine/scoring.config.ts';

type Kind = RequirementResult['kind'];

/** Evaluación sintética: un requisito por elemento de `kinds`, cumplido según `met`. */
function evaluacion(
  met: readonly boolean[],
  kinds: readonly Kind[],
  innecesarias = 0,
): EvaluationResult {
  return {
    requirements: kinds.map((kind, i) => ({
      requirementId: `r${i}`,
      kind,
      description: '',
      met: met[i] ?? false,
      slotIds: [],
    })),
    acceptedPlacements: {},
    rejectedPlacements: [],
    unnecessaryCards: Array.from({ length: innecesarias }, (_, n) => ({
      slotId: `s${n}`,
      cardId: 'x',
    })),
    isCorrect: kinds.every((_, i) => met[i] === true) && innecesarias === 0,
  };
}

/** Copia de la configuración real con cambios; el archivo real no se modifica. */
function conCambios(
  cambios: Partial<ScoringConfig>,
  pesos: Partial<ScoringConfig['weights']> = {},
) {
  return {
    ...scoringConfig,
    ...cambios,
    weights: { ...scoringConfig.weights, ...pesos },
  } satisfies ScoringConfig;
}

function sumaDesglose({ breakdown }: ScoreResult): number {
  return breakdown.trigger + breakdown.actions + breakdown.order + breakdown.speed;
}

/** Todas las combinaciones de requisitos cumplidos/incumplidos para `kinds`. */
function combinaciones(kinds: readonly Kind[]): boolean[][] {
  return Array.from({ length: 2 ** kinds.length }, (_, mascara) =>
    kinds.map((_, i) => (mascara & (1 << i)) !== 0),
  );
}

const OBJETIVO = scoringConfig.targetTimeMs.easy;
const MUY_LENTO = OBJETIVO * 10;
// 8 acciones: fallar una cuesta solo 5 puntos de precisión, el caso más exigente para el tope.
const OCHO_ACCIONES: Kind[] = ['trigger', ...Array<Kind>(8).fill('action'), 'order'];
const FALLA_UNA_ACCION = OCHO_ACCIONES.map((_, i) => i !== 8);
const TODO_CUMPLIDO = OCHO_ACCIONES.map(() => true);

describe('timeFactor', () => {
  it('vale 1 hasta el objetivo, 0.5 a mitad del decaimiento y 0 al doble', () => {
    expect(timeFactor(0, OBJETIVO, 2)).toBe(1);
    expect(timeFactor(OBJETIVO, OBJETIVO, 2)).toBe(1);
    expect(timeFactor(OBJETIVO * 1.5, OBJETIVO, 2)).toBe(0.5);
    expect(timeFactor(OBJETIVO * 2, OBJETIVO, 2)).toBe(0);
  });

  it('nunca es negativo ni mayor que 1', () => {
    for (let ms = -10_000; ms <= OBJETIVO * 5; ms += 997) {
      const f = timeFactor(ms, OBJETIVO, 2);
      expect(f).toBeGreaterThanOrEqual(0);
      expect(f).toBeLessThanOrEqual(1);
    }
  });

  it('decrece de forma monótona', () => {
    let anterior = 1;
    for (let ms = 0; ms <= OBJETIVO * 3; ms += 1_000) {
      const f = timeFactor(ms, OBJETIVO, 2);
      expect(f).toBeLessThanOrEqual(anterior);
      anterior = f;
    }
  });
});

describe('reparto de puntos', () => {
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

  it('ramas y resultados también suman a "orden y lógica", a partes iguales', () => {
    expect(scoringConfig.requirementBlock.rama).toBe('order');
    expect(scoringConfig.requirementBlock.resultado).toBe('order');
    const kinds: Kind[] = ['trigger', 'action', 'condition', 'rama', 'resultado', 'resultado'];
    // Cuatro requisitos en el bloque: 5 puntos cada uno.
    const r = calculateScore(evaluacion([true, true, true, false, true, false], kinds), 0, 'hard');
    expect(r.breakdown).toMatchObject({ trigger: 20, actions: 40, order: 10 });
  });

  it('condiciones y orden comparten "orden y lógica" a partes iguales', () => {
    expect(scoringConfig.requirementBlock.condition).toBe('order');
    const kinds: Kind[] = ['trigger', 'condition', 'order', 'order', 'order'];
    // Cuatro requisitos en el bloque: 5 puntos cada uno.
    const sinCondicion = calculateScore(
      evaluacion([true, false, true, true, true], kinds),
      0,
      'medium',
    );
    expect(sinCondicion.breakdown.order).toBe(15);
    const soloCondicion = calculateScore(
      evaluacion([true, true, false, false, false], kinds),
      0,
      'medium',
    );
    expect(soloCondicion.breakdown.order).toBe(5);
    // Una condición no suma ni a trigger ni a acciones.
    expect(soloCondicion.breakdown.actions).toBe(scoringConfig.weights.actions);
  });

  it('el reparto por bloque es configurable', () => {
    const config = conCambios({
      requirementBlock: { ...scoringConfig.requirementBlock, condition: 'actions' },
    });
    const kinds: Kind[] = ['action', 'condition', 'order'];
    const r = calculateScore(evaluacion([true, false, true], kinds), 0, 'medium', config);
    expect(r.breakdown).toMatchObject({ actions: 20, order: 20 });
  });

  it('resta 10 por carta innecesaria sin bajar de 0', () => {
    const kinds: Kind[] = ['action', 'action'];
    expect(calculateScore(evaluacion([true, false], kinds, 1), 0, 'easy').breakdown.actions).toBe(
      10,
    );
    expect(calculateScore(evaluacion([true, false], kinds, 3), 0, 'easy').breakdown.actions).toBe(
      0,
    );
  });

  it('expone penalty y cartasPenalizadas; penalty nunca supera los puntos de acciones', () => {
    const kinds: Kind[] = ['action', 'action'];
    const una = calculateScore(evaluacion([true, false], kinds, 1), 0, 'easy');
    expect(una).toMatchObject({ penalty: 10, cartasPenalizadas: 1 });
    // 3 × 10 = 30, pero solo había 20 puntos de acciones: se restan 20.
    const tres = calculateScore(evaluacion([true, false], kinds, 3), 0, 'easy');
    expect(tres).toMatchObject({ penalty: 20, cartasPenalizadas: 3 });
    const ninguna = calculateScore(evaluacion([true, true], kinds), 0, 'easy');
    expect(ninguna).toMatchObject({ penalty: 0, cartasPenalizadas: 0 });
  });

  it('usa los tiempos objetivo de cada dificultad', () => {
    const correcta = evaluacion([true], ['trigger']);
    expect(calculateScore(correcta, 90_000, 'medium').timeFactor).toBe(1);
    expect(calculateScore(correcta, 90_000, 'easy').timeFactor).toBe(0.5);
    expect(calculateScore(correcta, 240_000, 'hard').timeFactor).toBe(0);
  });

  it('es reproducible: mismas entradas, mismo resultado', () => {
    const e = evaluacion(FALLA_UNA_ACCION, OCHO_ACCIONES, 1);
    expect(calculateScore(e, 73_456, 'easy')).toEqual(calculateScore(e, 73_456, 'easy'));
  });
});

describe('tope de soluciones incorrectas', () => {
  it('con la configuración actual, el tope es 79 y se deriva de los pesos y el margen', () => {
    const { trigger, actions, order } = scoringConfig.weights;
    expect(minimumCorrectScore(scoringConfig)).toBe(trigger + actions + order);
    expect(incorrectSolutionCap(scoringConfig)).toBe(
      minimumCorrectScore(scoringConfig) - scoringConfig.incorrectSolutionMargin,
    );
    expect(incorrectSolutionCap(scoringConfig)).toBe(79);
  });

  it('cambiar un peso cambia el tope (trigger 30 → 89)', () => {
    expect(incorrectSolutionCap(conCambios({}, { trigger: 30 }))).toBe(89);
    expect(scoringConfig.weights.trigger).toBe(20);
  });

  it('cambiar el margen cambia el tope', () => {
    expect(incorrectSolutionCap(conCambios({ incorrectSolutionMargin: 5 }))).toBe(75);
    expect(incorrectSolutionCap(conCambios({ incorrectSolutionMargin: 0.5 }))).toBe(79.5);
  });

  it('una incorrecta rapidísima que falla una acción no supera el tope y recorta solo la rapidez', () => {
    // Sin tope: 75 de precisión + 18.75 de rapidez = 93.75.
    const r = calculateScore(evaluacion(FALLA_UNA_ACCION, OCHO_ACCIONES), 0, 'easy');
    expect(r.total).toBe(incorrectSolutionCap(scoringConfig));
    expect(r.breakdown).toEqual({ trigger: 20, actions: 35, order: 20, speed: 4 });
    expect(sumaDesglose(r)).toBe(r.total);
  });

  it('una correcta muy lenta no se recorta: obtiene exactamente el mínimo por precisión', () => {
    const r = calculateScore(evaluacion(TODO_CUMPLIDO, OCHO_ACCIONES), MUY_LENTO, 'easy');
    expect(r.total).toBe(minimumCorrectScore(scoringConfig));
    expect(r.breakdown.speed).toBe(0);
  });

  it('una correcta nunca se recorta aunque supere el tope', () => {
    const r = calculateScore(evaluacion(TODO_CUMPLIDO, OCHO_ACCIONES), OBJETIVO * 1.5, 'easy');
    expect(r.total).toBe(90);
    expect(r.total).toBeGreaterThan(incorrectSolutionCap(scoringConfig));
  });

  it('la correcta en el tiempo objetivo sigue dando 100', () => {
    expect(calculateScore(evaluacion(TODO_CUMPLIDO, OCHO_ACCIONES), OBJETIVO, 'easy').total).toBe(
      100,
    );
  });

  it('con otros pesos, ninguna incorrecta supera a una correcta lenta', () => {
    // Rapidez muy pesada: sin tope, una incorrecta rápida ganaría con facilidad.
    const config = conCambios(
      { unnecessaryCardPenalty: 3, incorrectSolutionMargin: 2 },
      { trigger: 15, actions: 35, order: 10, speed: 60 },
    );
    const kinds: Kind[] = [
      'trigger',
      'action',
      'action',
      'action',
      'action',
      'action',
      'order',
      'order',
    ];
    const peorCorrecta = calculateScore(
      evaluacion(TODO_CUMPLIDO, kinds),
      MUY_LENTO,
      'easy',
      config,
    );
    expect(peorCorrecta.total).toBe(60);

    for (const met of combinaciones(kinds)) {
      for (const innecesarias of [0, 1, 2]) {
        const e = evaluacion(met, kinds, innecesarias);
        if (e.isCorrect) continue;
        const r = calculateScore(e, 0, 'easy', config);
        expect(r.total).toBeLessThanOrEqual(incorrectSolutionCap(config));
        expect(r.total).toBeLessThan(peorCorrecta.total);
        expect(sumaDesglose(r)).toBe(r.total);
      }
    }
  });
});

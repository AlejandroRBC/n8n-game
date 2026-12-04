import { describe, expect, it } from 'vitest';
import { cardsById } from '../../src/data/cards/index.ts';
import { solicitudCertificado as desafio } from '../../src/data/challenges/medium/solicitud-certificado.ts';
import { buildErrors, findSubstitutions } from '../../src/engine/errors.ts';
import { calculateScore } from '../../src/engine/scoring.ts';
import { scoringConfig } from '../../src/engine/scoring.config.ts';
import { validateSolution } from '../../src/engine/validateSolution.ts';
import type { Placements } from '../../src/types/board.ts';
import * as escenario from './escenarios.ts';

const OBJETIVO = scoringConfig.targetTimeMs.medium;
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

const conCondicion = (cardId: string | undefined): Placements => {
  const sinCondicion = Object.fromEntries(
    Object.entries(REFERENCIA).filter(([slotId]) => slotId !== 'slot-check'),
  );
  return cardId === undefined ? sinCondicion : { ...sinCondicion, 'slot-check': cardId };
};

describe('solicitud de certificado (intermedio)', () => {
  it.each(['condition-verify-info', 'condition-request-complete'])(
    'correcta con %s: 100 puntos y sin errores',
    (condicion) => {
      const { evaluation, score, errores } = evaluar(conCondicion(condicion));
      expect(evaluation.isCorrect).toBe(true);
      expect(score.total).toBe(100);
      expect(score.breakdown).toEqual({ trigger: 20, actions: 40, order: 20, speed: 20 });
      expect(errores).toEqual([]);
    },
  );

  it('sin condición: un único error (R2) que agrupa R5 y R6; ningún error de orden', () => {
    const { evaluation, errores } = evaluar(conCondicion(undefined));
    const incumplidos = evaluation.requirements.filter((r) => !r.met).map((r) => r.requirementId);
    // R5 y R6 siguen sin cumplirse (no se evalúan), aunque no generen error propio.
    expect(incumplidos).toEqual([
      'req-condition-check',
      'req-order-form-before-check',
      'req-order-check-before-save',
    ]);
    expect(errores).toHaveLength(1);
    expect(errores[0]).toMatchObject({
      kind: 'requirement',
      requirementId: 'req-condition-check',
      slotIds: ['slot-check'],
      groupedRequirementIds: ['req-order-form-before-check', 'req-order-check-before-save'],
    });
    const mensaje = errores[0]?.message ?? '';
    expect(mensaje.startsWith(mensajeDe('req-condition-check'))).toBe(true);
    expect(mensaje).toContain('«El formulario recibido debe ir antes de la comprobación»');
    expect(mensaje).toContain('«La comprobación debe ir antes de guardar la información»');
  });

  it('sin condición: el desglose no cambia (20 + 40 + 5 + 14 = 79)', () => {
    const { score } = evaluar(conCondicion(undefined));
    // Orden y lógica: 4 requisitos de 5 puntos; solo se cumple R7.
    expect(score.breakdown).toEqual({ trigger: 20, actions: 40, order: 5, speed: 14 });
    // Precisión 65/80; la rapidez (16,25) se recorta al tope de 79 de una incorrecta.
    expect(score.precision).toBe(65 / 80);
    expect(score.total).toBe(79);
  });

  it('sin Guardar información: un único error (R3) que agrupa R6 y R7', () => {
    const sinGuardar = Object.fromEntries(
      Object.entries(REFERENCIA).filter(([slotId]) => slotId !== 'slot-save'),
    );
    const { errores } = evaluar(sinGuardar);
    expect(errores).toHaveLength(1);
    expect(errores[0]).toMatchObject({
      requirementId: 'req-save-info',
      groupedRequirementIds: ['req-order-check-before-save', 'req-order-save-before-email'],
    });
    expect(errores[0]?.message.startsWith(mensajeDe('req-save-info'))).toBe(true);
  });

  it('orden incorrecto con todas las cartas: el error de orden no se oculta', () => {
    const { evaluation, errores } = evaluar({
      ...REFERENCIA,
      'slot-save': 'action-send-email',
      'slot-email': 'action-save-info',
    });
    const r7 = evaluation.requirements.find(
      (r) => r.requirementId === 'req-order-save-before-email',
    );
    expect(r7).toMatchObject({ met: false, failureReason: 'wrong-order' });
    expect(r7?.blockedBy).toBeUndefined();
    expect(errores).toEqual([
      expect.objectContaining({
        kind: 'requirement',
        requirementId: 'req-order-save-before-email',
        message: mensajeDe('req-order-save-before-email'),
      }),
    ]);
  });

  it('cada requisito de orden y lógica vale 5 puntos', () => {
    const { score } = evaluar({
      ...REFERENCIA,
      'slot-save': 'action-send-email',
      'slot-email': 'action-save-info',
    });
    // Correo y guardado invertidos: solo falla R7 (R6 se cumple porque la comprobación
    // sigue antes de guardar). 20 − 5.
    expect(score.breakdown.order).toBe(15);
  });

  it('es reproducible: mismas entradas, mismo resultado', () => {
    for (const solucion of escenario.todasLasSoluciones(desafio)) {
      expect(evaluar(solucion, 100_000)).toEqual(evaluar(solucion, 100_000));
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

describe('agrupación de sustitución', () => {
  it('Filtrar registros en el lugar de la condición: un único error de sustitución', () => {
    const { evaluation, score, errores } = evaluar(conCondicion('processing-filter-records'));
    const sustituciones = errores.filter((e) => e.kind === 'substitution');
    expect(sustituciones).toEqual([
      {
        kind: 'substitution',
        message: expect.stringContaining(mensajeDe('req-condition-check')) as unknown,
        requirementId: 'req-condition-check',
        slotIds: ['slot-check'],
        groupedRequirementIds: ['req-order-form-before-check', 'req-order-check-before-save'],
        slotId: 'slot-check',
        cardId: 'processing-filter-records',
      },
    ]);
    // Ni error de requisito R2 ni error de carta incompatible por separado.
    expect(errores.filter((e) => e.requirementId === 'req-condition-check')).toHaveLength(1);
    expect(errores.some((e) => e.kind === 'incompatible-card')).toBe(false);
    // Solo agrupa mensajes: la evaluación y la penalización no cambian.
    expect(evaluation.rejectedPlacements).toHaveLength(1);
    expect(score.cartasPenalizadas).toBe(1);
  });

  it('una acción distractora en el lugar de Guardar información: sustitución de R3', () => {
    const { errores } = evaluar({ ...REFERENCIA, 'slot-save': 'action-query-api' });
    expect(errores.filter((e) => e.kind === 'substitution').map((e) => e.requirementId)).toEqual([
      'req-save-info',
    ]);
    expect(errores.some((e) => e.kind === 'unnecessary-card')).toBe(false);
  });

  it('no agrupa si la carta sobrante está en otro espacio que el de la carta que falta', () => {
    const { evaluation, errores } = evaluar({
      ...REFERENCIA,
      'slot-save': 'action-query-api',
      'slot-email': 'action-save-info',
    });
    expect(findSubstitutions(evaluation)).toEqual([]);
    expect(errores.map((e) => e.requirementId ?? e.kind)).toContain('req-send-email');
    expect(errores.map((e) => e.kind)).toContain('unnecessary-card');
  });

  it('no agrupa una carta repetida: conserva su propio error', () => {
    const { errores, score } = evaluar({ ...REFERENCIA, 'slot-email': 'action-save-info' });
    expect(errores.map((e) => e.kind)).toEqual(['requirement', 'duplicated-card']);
    expect(errores.find((e) => e.kind === 'duplicated-card')).toMatchObject({
      slotId: 'slot-email',
      cardId: 'action-save-info',
    });
    // Falta el correo: su error agrupa R7, que depende de él.
    expect(errores[0]).toMatchObject({
      requirementId: 'req-send-email',
      groupedRequirementIds: ['req-order-save-before-email'],
    });
    expect(score.cartasPenalizadas).toBe(1);
  });
});

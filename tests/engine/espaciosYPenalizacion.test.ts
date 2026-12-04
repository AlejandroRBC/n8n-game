import { describe, expect, it } from 'vitest';
import { cardsById } from '../../src/data/cards/index.ts';
import { studentRegistration as registro } from '../../src/data/challenges/easy/student-registration.ts';
import { buildErrors } from '../../src/engine/errors.ts';
import type { EvaluationResult } from '../../src/engine/evaluationTypes.ts';
import { scoringConfig } from '../../src/engine/scoring.config.ts';
import { calculateScore } from '../../src/engine/scoring.ts';
import { validateSolution } from '../../src/engine/validateSolution.ts';
import type { Placements } from '../../src/types/board.ts';
import { cartas, desafio as sintetico } from './desafioSintetico.ts';

function evaluarRegistro(colocaciones: Placements) {
  const evaluacion = validateSolution(registro, colocaciones, cardsById);
  return { evaluacion, errores: buildErrors(evaluacion, cardsById) };
}

function espaciosDe(evaluacion: EvaluationResult, requirementId: string): string[] | undefined {
  return evaluacion.requirements.find((r) => r.requirementId === requirementId)?.slotIds;
}

const REFERENCIA = registro.referenceSolution;

/** La referencia sin la carta de `slotId`. */
function sinEspacio(slotId: string): Placements {
  return Object.fromEntries(Object.entries(REFERENCIA).filter(([id]) => id !== slotId));
}

describe('slotIds de los requisitos', () => {
  it('contenido no cumplido: el espacio de referencia de la carta que falta', () => {
    const { evaluacion, errores } = evaluarRegistro({
      ...REFERENCIA,
      'slot-trigger': 'trigger-email-received',
    });
    expect(espaciosDe(evaluacion, 'req-trigger-form')).toEqual(['slot-trigger']);
    expect(errores.find((e) => e.requirementId === 'req-trigger-form')?.slotIds).toEqual([
      'slot-trigger',
    ]);
  });

  it('contenido no cumplido con el espacio vacío: también el espacio de referencia', () => {
    const sinCorreo = sinEspacio('slot-email');
    expect(espaciosDe(evaluarRegistro(sinCorreo).evaluacion, 'req-send-email')).toEqual([
      'slot-email',
    ]);
  });

  it('contenido cumplido: los espacios del jugador con la carta aceptada', () => {
    const { evaluacion } = evaluarRegistro(REFERENCIA);
    expect(espaciosDe(evaluacion, 'req-save-info')).toEqual(['slot-save']);
  });

  it('alternativa válida en otro espacio: sin errores, ningún espacio marcado como error', () => {
    // Referencia: t1 en s0, a en s1, b en s2. Alternativa: t2 en s0 y b en la otra rama (s3).
    const evaluacion = validateSolution(sintetico, { s0: 't2', s1: 'a', s3: 'b' }, cartas);
    const errores = buildErrors(evaluacion, cartas);

    // 1. No hay errores.
    expect(evaluacion.isCorrect).toBe(true);
    expect(errores).toEqual([]);

    // 2. El requisito cumplido señala los espacios del jugador con la carta alternativa
    //    (b en s3, no en s2 como la referencia).
    const espaciosAlternativos = espaciosDe(evaluacion, 'rb');
    expect(espaciosAlternativos).toEqual(['s3']);

    // 3. Ningún error contiene esos espacios.
    const espaciosConError = errores.flatMap((e) => [
      ...(e.slotIds ?? []),
      ...(e.slotId === undefined ? [] : [e.slotId]),
    ]);
    for (const slotId of espaciosAlternativos ?? []) {
      expect(espaciosConError).not.toContain(slotId);
    }
  });

  it('orden incorrecto con las cartas presentes: los espacios del jugador implicados', () => {
    const { evaluacion, errores } = evaluarRegistro({
      'slot-trigger': 'trigger-form-received',
      'slot-save': 'action-send-email',
      'slot-email': 'action-save-info',
    });
    expect(espaciosDe(evaluacion, 'req-order-save-before-email')).toEqual([
      'slot-save',
      'slot-email',
    ]);
    expect(errores.map((e) => e.requirementId)).toEqual(['req-order-save-before-email']);
  });

  it('orden incorrecto en ramas hermanas: espacios del jugador, no de la referencia', () => {
    const evaluacion = validateSolution(sintetico, { s0: 't1', s2: 'a', s3: 'b' }, cartas);
    expect(espaciosDe(evaluacion, 'ro')).toEqual(['s2', 's3']);
  });

  it('orden no comprobable: incluye los espacios de referencia de las cartas ausentes', () => {
    const sinGuardar = sinEspacio('slot-save');
    const { evaluacion } = evaluarRegistro(sinGuardar);
    expect(espaciosDe(evaluacion, 'req-order-save-before-email')).toEqual(['slot-save']);
    // Sin ninguna de las dos cartas, se señalan ambas posiciones de referencia.
    const vacia = evaluarRegistro({}).evaluacion;
    expect(espaciosDe(vacia, 'req-order-save-before-email')).toEqual(['slot-save', 'slot-email']);
  });

  it('los errores de carta conservan su slotId y no traen slotIds', () => {
    // La API no ocupa el espacio de la carta que falta (el correo), así que no es una sustitución.
    const { errores } = evaluarRegistro({
      'slot-trigger': 'trigger-form-received',
      'slot-save': 'action-query-api',
      'slot-email': 'action-save-info',
    });
    const innecesaria = errores.find((e) => e.kind === 'unnecessary-card');
    expect(innecesaria?.slotId).toBe('slot-save');
    expect(innecesaria?.slotIds).toBeUndefined();
  });
});

describe('penalización expuesta en ScoreResult', () => {
  const puntuar = (colocaciones: Placements) =>
    calculateScore(evaluarRegistro(colocaciones).evaluacion, 0, 'easy');

  it('sin cartas sobrantes: penalty 0 y cartasPenalizadas 0', () => {
    expect(puntuar(REFERENCIA)).toMatchObject({ penalty: 0, cartasPenalizadas: 0 });
  });

  it('penalty = penalización por carta × cartas innecesarias', () => {
    const r = puntuar({ ...REFERENCIA, 'slot-email': 'action-query-api' });
    expect(r.cartasPenalizadas).toBe(1);
    expect(r.penalty).toBe(scoringConfig.unnecessaryCardPenalty * 1);
    expect(r.breakdown.actions).toBe(scoringConfig.weights.actions / 2 - r.penalty);
  });

  it('acciones no baja de 0: penalty se limita a los puntos de acciones disponibles', () => {
    // Ninguna acción requerida colocada: hay 0 puntos de acciones que restar.
    const r = puntuar({
      'slot-trigger': 'trigger-form-received',
      'slot-email': 'action-query-api',
    });
    expect(r.cartasPenalizadas).toBe(1);
    expect(r.breakdown.actions).toBe(0);
    expect(r.penalty).toBe(0);
  });
});

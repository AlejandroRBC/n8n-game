import { describe, expect, it } from 'vitest';
import { cardsById } from '../../src/data/cards/index.ts';
import { challengesByDifficulty } from '../../src/data/challenges/index.ts';
import { canPlaceCard } from '../../src/engine/compatibility.ts';
import { buildErrors } from '../../src/engine/errors.ts';
import { calculateScore } from '../../src/engine/scoring.ts';
import { scoringConfig } from '../../src/engine/scoring.config.ts';
import { validateSolution } from '../../src/engine/validateSolution.ts';
import type { Placements } from '../../src/types/board.ts';
import type { Challenge } from '../../src/types/challenge.ts';
import * as escenario from './escenarios.ts';

const OBJETIVO = scoringConfig.targetTimeMs.easy;

function evaluar(challenge: Challenge, solucion: Placements, elapsedMs = OBJETIVO) {
  const evaluation = validateSolution(challenge, solucion, cardsById);
  return {
    evaluation,
    score: calculateScore(evaluation, elapsedMs, challenge.difficulty),
    errores: buildErrors(evaluation, cardsById),
  };
}

function incumplidos(evaluation: ReturnType<typeof validateSolution>): string[] {
  return evaluation.requirements.filter((r) => !r.met).map((r) => r.requirementId);
}

const faciles = challengesByDifficulty('easy');

describe.each(faciles.map((c) => [c.id, c] as const))('desafío fácil %s', (_id, challenge) => {
  const correcto = evaluar(challenge, escenario.correcta(challenge));

  it('solución correcta: 100 puntos en el tiempo objetivo y sin errores', () => {
    expect(correcto.evaluation.isCorrect).toBe(true);
    expect(correcto.score.total).toBe(100);
    expect(correcto.score.precision).toBe(1);
    expect(correcto.errores).toEqual([]);
  });

  it('trigger faltante: pierde los puntos de trigger y lo explica', () => {
    const { evaluation, score, errores } = evaluar(challenge, escenario.sinTrigger(challenge));
    const reqTrigger = challenge.evaluation.requirements.filter((r) => r.kind === 'trigger');
    expect(incumplidos(evaluation)).toEqual(reqTrigger.map((r) => r.id));
    expect(score.breakdown.trigger).toBe(0);
    expect(errores.map((e) => e.message)).toEqual(reqTrigger.map((r) => r.failureMessage));
    expect(score.total).toBeLessThan(correcto.score.total);
  });

  it('acción faltante: incumple el requisito y explica el orden que no se puede comprobar', () => {
    const { solucion, requisito } = escenario.sinAccion(challenge);
    const { evaluation, score, errores } = evaluar(challenge, solucion);
    expect(incumplidos(evaluation)).toContain(requisito);
    expect(score.breakdown.actions).toBeLessThan(scoringConfig.weights.actions);
    expect(errores.some((e) => e.requirementId === requisito)).toBe(true);
    expect(evaluation.isCorrect).toBe(false);
  });

  it('orden incorrecto: solo falla el requisito de orden', () => {
    const { solucion, requisito } = escenario.ordenInvertido(challenge);
    const { evaluation, score, errores } = evaluar(challenge, solucion);
    expect(incumplidos(evaluation)).toEqual([requisito]);
    expect(evaluation.requirements.find((r) => r.requirementId === requisito)?.failureReason).toBe(
      'wrong-order',
    );
    expect(score.breakdown.trigger).toBe(scoringConfig.weights.trigger);
    expect(score.breakdown.actions).toBe(scoringConfig.weights.actions);
    expect(score.breakdown.order).toBeLessThan(scoringConfig.weights.order);
    expect(errores).toHaveLength(1);
  });

  it('acción innecesaria: se detecta, se explica y se penaliza', () => {
    const { solucion, cardId } = escenario.conAccionInnecesaria(challenge);
    const { evaluation, score, errores } = evaluar(challenge, solucion);
    expect(evaluation.unnecessaryCards.map((u) => u.cardId)).toEqual([cardId]);
    // Ocupa el lugar de la última acción requerida: un único error de sustitución.
    expect(errores.filter((e) => e.cardId === cardId).map((e) => e.kind)).toEqual(['substitution']);
    expect(evaluation.isCorrect).toBe(false);
    expect(score.total).toBeLessThan(correcto.score.total);
  });

  it('solución vacía: 0 puntos y todos los requisitos explicados', () => {
    const { evaluation, score, errores } = evaluar(challenge, {});
    expect(score.total).toBe(0);
    expect(score.precision).toBe(0);
    expect(evaluation.requirements.every((r) => !r.met)).toBe(true);
    // Cada requisito se explica una vez: con su propio error o agrupado en el de una carta.
    const explicados = errores.flatMap((e) => [
      ...(e.requirementId === undefined ? [] : [e.requirementId]),
      ...(e.groupedRequirementIds ?? []),
    ]);
    expect(explicados.sort()).toEqual(challenge.evaluation.requirements.map((r) => r.id).sort());
  });

  it('carta repetida: el motor rechaza el segundo uso y lo explica', () => {
    const { solucion, slotId } = escenario.conCartaRepetida(challenge);
    const repetida = solucion[slotId] ?? '';
    const slot = challenge.slots.find((s) => s.id === slotId);
    const card = cardsById.get(repetida);
    if (slot === undefined || card === undefined) throw new Error('escenario mal construido');
    const otras = Object.entries(solucion)
      .filter(([id]) => id !== slotId)
      .map(([, c]) => c);
    expect(canPlaceCard(slot, card, otras)).toBe(false);

    const { evaluation, score, errores } = evaluar(challenge, solucion);
    expect(evaluation.rejectedPlacements).toEqual([
      { slotId, cardId: repetida, reason: 'duplicated' },
    ]);
    expect(evaluation.acceptedPlacements[slotId]).toBeUndefined();
    expect(errores.some((e) => e.kind === 'duplicated-card' && e.slotId === slotId)).toBe(true);
    expect(score.total).toBeLessThan(correcto.score.total);
  });

  it('carta de categoría incompatible: se rechaza al colocar y al validar', () => {
    const { solucion, slotId } = escenario.conCartaIncompatible(challenge);
    const cardId = solucion[slotId] ?? '';
    const slot = challenge.slots.find((s) => s.id === slotId);
    const card = cardsById.get(cardId);
    if (slot === undefined || card === undefined) throw new Error('escenario mal construido');
    expect(canPlaceCard(slot, card, [])).toBe(false);

    const { evaluation, score, errores } = evaluar(challenge, solucion);
    expect(evaluation.rejectedPlacements).toContainEqual({
      slotId,
      cardId,
      reason: 'incompatible-category',
    });
    // El trigger ocupa el lugar de una acción requerida: se explica como sustitución.
    expect(errores.filter((e) => e.slotId === slotId).map((e) => e.kind)).toEqual(['substitution']);
    expect(score.total).toBeLessThan(correcto.score.total);
  });

  it('es reproducible: mismas entradas, mismo resultado', () => {
    for (const solucion of escenario.todasLasSoluciones(challenge)) {
      expect(evaluar(challenge, solucion, 75_000)).toEqual(evaluar(challenge, solucion, 75_000));
    }
  });

  it('propiedad: ninguna solución incorrecta supera a una correcta, aunque sea más rápida', () => {
    const muyLento = OBJETIVO * 10;
    let peorCorrecta = Infinity;
    let mejorIncorrecta = -Infinity;
    for (const solucion of escenario.todasLasSoluciones(challenge)) {
      const { evaluation, score } = evaluar(challenge, solucion, 0);
      if (evaluation.isCorrect) {
        peorCorrecta = Math.min(peorCorrecta, evaluar(challenge, solucion, muyLento).score.total);
      } else {
        mejorIncorrecta = Math.max(mejorIncorrecta, score.total);
      }
    }
    expect(peorCorrecta).toBeLessThan(Infinity);
    expect(mejorIncorrecta).toBeLessThan(peorCorrecta);
  });
});

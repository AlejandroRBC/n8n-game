import type { Difficulty } from '../types/challenge.ts';
import type { EvaluationResult, RequirementResult } from './evaluationTypes.ts';
import { scoringConfig, type PrecisionBlock, type ScoringConfig } from './scoring.config.ts';

export interface ScoreBreakdown {
  trigger: number;
  actions: number;
  order: number;
  speed: number;
}

export interface ScoreResult {
  /** Suma del desglose. Sin redondear: el redondeo es tarea de la presentación. */
  total: number;
  breakdown: ScoreBreakdown;
  /** Proporción 0..1 de los puntos de precisión (trigger + acciones + orden) obtenidos. */
  precision: number;
  /** Factor 0..1 aplicado a la rapidez según el tiempo empleado. */
  timeFactor: number;
  /**
   * Puntos restados de "acciones": `unnecessaryCardPenalty × cartasPenalizadas`, limitado
   * para que acciones no baje de 0. Ya está descontado en `breakdown.actions`. 0 si no hay.
   */
  penalty: number;
  /**
   * Número de cartas penalizadas: las que sobran (innecesarias) más las colocaciones
   * rechazadas (cartas repetidas o incompatibles con el espacio).
   */
  cartasPenalizadas: number;
}

/**
 * Factor de tiempo: 1 hasta el objetivo y decaimiento lineal hasta 0 en
 * `objetivo × decayEndMultiplier`. Nunca es negativo.
 * TODO(decisión pendiente): fórmula exacta de la bonificación de tiempo (documento, sección 15, punto 5).
 */
export function timeFactor(
  elapsedMs: number,
  targetMs: number,
  decayEndMultiplier: number,
): number {
  const finMs = targetMs * decayEndMultiplier;
  if (elapsedMs <= targetMs) return 1;
  if (elapsedMs >= finMs) return 0;
  return (finMs - elapsedMs) / (finMs - targetMs);
}

/**
 * Reparte el peso de un bloque a partes iguales entre los requisitos asignados a él
 * (`config.requirementBlock`) y suma los cumplidos. Sin requisitos, el bloque vale entero.
 */
function shareOfMet(
  results: readonly RequirementResult[],
  block: PrecisionBlock,
  config: ScoringConfig,
): number {
  const weight = config.weights[block];
  const delBloque = results.filter((result) => config.requirementBlock[result.kind] === block);
  if (delBloque.length === 0) return weight;
  return (weight * delBloque.filter((result) => result.met).length) / delBloque.length;
}

/**
 * Puntaje mínimo de una solución correcta: todos los puntos de precisión y rapidez 0.
 * Es el mínimo porque la rapidez nunca resta.
 */
export function minimumCorrectScore(config: ScoringConfig): number {
  const { trigger, actions, order } = config.weights;
  return trigger + actions + order;
}

/** Total máximo que puede obtener una solución incorrecta. Derivado de la configuración. */
export function incorrectSolutionCap(config: ScoringConfig): number {
  return minimumCorrectScore(config) - config.incorrectSolutionMargin;
}

/**
 * Precisión sobre velocidad: recorta solo la rapidez de una solución incorrecta para que el
 * total no supere `incorrectSolutionCap`. Nunca toca los puntos de precisión, así que si estos
 * ya superan el tope la rapidez queda en 0 y el total es solo la precisión.
 */
function capIncorrectSpeed(speed: number, puntosPrecision: number, config: ScoringConfig): number {
  return Math.max(0, Math.min(speed, incorrectSolutionCap(config) - puntosPrecision));
}

/** Calcula la puntuación de una evaluación. Pura: el tiempo entra como parámetro. */
export function calculateScore(
  evaluation: EvaluationResult,
  elapsedMs: number,
  difficulty: Difficulty,
  config: ScoringConfig = scoringConfig,
): ScoreResult {
  const { weights } = config;
  const penalizadas = evaluation.unnecessaryCards.length + evaluation.rejectedPlacements.length;
  const trigger = shareOfMet(evaluation.requirements, 'trigger', config);
  const accionesSinPenalizar = shareOfMet(evaluation.requirements, 'actions', config);
  const actions = Math.max(0, accionesSinPenalizar - penalizadas * config.unnecessaryCardPenalty);
  const order = shareOfMet(evaluation.requirements, 'order', config);

  const maximoPrecision = minimumCorrectScore(config);
  const puntosPrecision = trigger + actions + order;
  const precision = maximoPrecision > 0 ? puntosPrecision / maximoPrecision : 1;
  const factor = timeFactor(elapsedMs, config.targetTimeMs[difficulty], config.decayEndMultiplier);
  const rapidezSinTope = weights.speed * precision * factor;
  const speed = evaluation.isCorrect
    ? rapidezSinTope
    : capIncorrectSpeed(rapidezSinTope, puntosPrecision, config);

  return {
    total: puntosPrecision + speed,
    breakdown: { trigger, actions, order, speed },
    precision,
    timeFactor: factor,
    penalty: accionesSinPenalizar - actions,
    cartasPenalizadas: penalizadas,
  };
}

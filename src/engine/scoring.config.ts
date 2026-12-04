import type { Difficulty, Requirement } from '../types/challenge.ts';

export interface ScoringWeights {
  trigger: number;
  actions: number;
  order: number;
  speed: number;
}

/** Bloques de precisión: cada uno reparte su peso entre los requisitos que tiene asignados. */
export type PrecisionBlock = Exclude<keyof ScoringWeights, 'speed'>;

export interface ScoringConfig {
  weights: ScoringWeights;
  /**
   * Bloque al que suma cada tipo de requisito. El peso del bloque se reparte a partes
   * iguales entre todos sus requisitos, sean del tipo que sean.
   */
  requirementBlock: Record<Requirement['kind'], PrecisionBlock>;
  /** Puntos que se restan de "acciones" por cada carta innecesaria o colocación rechazada. */
  unnecessaryCardPenalty: number;
  /** Tiempo objetivo por dificultad, en ms. Hasta este tiempo la rapidez vale completa. */
  targetTimeMs: Record<Difficulty, number>;
  /** La bonificación de rapidez llega a 0 en `targetTime × decayEndMultiplier`. */
  decayEndMultiplier: number;
  /**
   * Distancia entre el total máximo de una solución incorrecta y el mínimo de una correcta.
   * El tope no se guarda aquí: lo calcula `incorrectSolutionCap(config)` a partir de los pesos.
   */
  incorrectSolutionMargin: number;
}

export const scoringConfig: ScoringConfig = {
  // TODO(decisión pendiente): distribución definitiva de los puntos (documento, sección 15, punto 4).
  weights: { trigger: 20, actions: 40, order: 20, speed: 20 },
  // TODO(decisión pendiente): las condiciones comparten "orden y lógica" con los requisitos de
  // orden, a partes iguales (propuesta del desafío solicitud-certificado; sección 15, punto 4).
  // TODO(decisión pendiente): ramas y resultados también suman a "orden y lógica", a partes
  // iguales (propuesta del desafío evaluacion-becas; sección 15, punto 4).
  requirementBlock: {
    trigger: 'trigger',
    action: 'actions',
    order: 'order',
    condition: 'order',
    rama: 'order',
    resultado: 'order',
  },
  // TODO(decisión pendiente): penalización provisional, parte de la distribución de puntos (sección 15, punto 4).
  unnecessaryCardPenalty: 10,
  // Tiempos propuestos en la sección 7.2, a validar con pruebas de uso.
  targetTimeMs: { easy: 60_000, medium: 90_000, hard: 120_000 },
  // TODO(decisión pendiente): fórmula de la bonificación de tiempo (sección 15, punto 5).
  decayEndMultiplier: 2,
  // TODO(decisión pendiente): tope provisional para garantizar "precisión sobre velocidad" (sección 15, punto 4).
  incorrectSolutionMargin: 1,
};

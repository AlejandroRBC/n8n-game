import type { Placements } from '../types/board.ts';
import type { Requirement } from '../types/challenge.ts';

/**
 * Solución enviada por el jugador: `slotId → cardId` (el mismo `Placements` del tablero).
 * - Un espacio contiene como máximo una carta (lo garantiza la forma del registro).
 * - Un espacio sin clave está vacío.
 * - Las claves que no son espacios del desafío se ignoran.
 * - Una carta repetida o de categoría incompatible no cuenta para los requisitos:
 *   se rechaza y se informa como error (ver `RejectedPlacement`).
 */
export type Solution = Placements;

/** Una carta concreta en un espacio concreto. */
export interface PlacedCard {
  slotId: string;
  cardId: string;
}

/**
 * Por qué no se cumplió un requisito:
 * - `missing-card`: ninguna carta aceptada está colocada (requisito de contenido o condición).
 * - `missing-order-cards`: falta alguna de las cartas cuyo orden se evalúa.
 * - `wrong-order`: las cartas están, pero no en el orden del grafo de conexiones; en una
 *   condición, la carta aceptada solo aparece en espacios sin espacio anterior.
 */
export type FailureReason = 'missing-card' | 'missing-order-cards' | 'wrong-order';

export interface RequirementResult {
  requirementId: string;
  kind: Requirement['kind'];
  description: string;
  met: boolean;
  /** Solo si `met` es `false`. */
  failureReason?: FailureReason;
  /** Mensaje explicado del requisito; solo si `met` es `false`. */
  failureMessage?: string;
  /**
   * Espacios relacionados con el requisito, en el orden del tablero:
   * - Cumplido: espacios del jugador con las cartas que lo cumplen.
   * - Contenido o condición sin carta: espacios donde la referencia pone una carta aceptada.
   * - Condición en orden incorrecto: espacios del jugador con la carta aceptada.
   * - Orden incorrecto: espacios del jugador con las cartas cuyo orden falla.
   * - Orden no comprobable: espacios de referencia de las cartas que faltan.
   * Solo informativo (para señalar el tablero): no interviene en la evaluación.
   */
  slotIds: string[];
  /**
   * Solo en órdenes no comprobables (`missing-order-cards`): ids de los requisitos de
   * contenido o condición sin carta (`missing-card`) que piden alguna de las cartas ausentes.
   * El orden depende de esas cartas, así que su error se agrupa en el de la carta que falta.
   */
  blockedBy?: string[];
}

/** Colocación que el motor no acepta y que, por tanto, no cuenta para ningún requisito. */
export interface RejectedPlacement extends PlacedCard {
  reason: 'unknown-card' | 'incompatible-category' | 'duplicated';
}

export interface EvaluationResult {
  requirements: RequirementResult[];
  /** Colocaciones válidas sobre las que se evaluaron los requisitos. */
  acceptedPlacements: Placements;
  rejectedPlacements: RejectedPlacement[];
  /** Cartas válidas colocadas que ningún requisito necesita. */
  unnecessaryCards: PlacedCard[];
  /** Todos los requisitos cumplidos, sin cartas innecesarias ni colocaciones rechazadas. */
  isCorrect: boolean;
}

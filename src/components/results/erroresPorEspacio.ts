import type { ExplainedError } from '../../engine/errors.ts';
import type { EvaluationResult } from '../../engine/evaluationTypes.ts';
import type { Placements } from '../../types/board.ts';
import type { Challenge } from '../../types/challenge.ts';
import { TEXTOS } from '../ui/textos.ts';

export interface ErroresDelTablero {
  /** slotId → errores que se marcan en ese espacio del tablero del jugador. */
  porEspacio: ReadonlyMap<string, readonly ExplainedError[]>;
  /** Errores que no se pueden asociar a ningún espacio. */
  generales: ExplainedError[];
  /** Cartas colocadas que ningún requisito necesita (zona de sobrantes). */
  sobrantes: ExplainedError[];
}

/** Espacios donde la solución de referencia pone alguna de `cardIds`. */
function espaciosDeReferencia(desafio: Challenge, cardIds: readonly string[]): string[] {
  return desafio.slots
    .filter((espacio) => cardIds.includes(desafio.referenceSolution[espacio.id] ?? ''))
    .map((espacio) => espacio.id);
}

/** Espacios del jugador que contienen alguna de `cardIds`, en el orden del tablero. */
function espaciosDelJugador(
  desafio: Challenge,
  colocaciones: Placements,
  cardIds: readonly string[],
): string[] {
  return desafio.slots
    .filter((espacio) => cardIds.includes(colocaciones[espacio.id] ?? ''))
    .map((espacio) => espacio.id);
}

/**
 * Espacios a los que se refiere un error. El motor solo da `slotId` en los errores
 * ligados a una carta colocada; para los errores de requisito se deduce aquí:
 * - Falta una carta (trigger o acción): el espacio donde la referencia la coloca.
 * - Orden incorrecto: los espacios del jugador con las cartas cuyo orden falla.
 * - Orden sin sus cartas: ninguno (ya se marcan los espacios de las cartas que faltan).
 */
export function espaciosDelError(
  error: ExplainedError,
  desafio: Challenge,
  evaluacion: EvaluationResult,
): string[] {
  if (error.slotId !== undefined) return [error.slotId];
  if (error.kind !== 'requirement') return [];
  const requisito = desafio.evaluation.requirements.find((r) => r.id === error.requirementId);
  const resultado = evaluacion.requirements.find((r) => r.requirementId === error.requirementId);
  if (requisito === undefined || resultado === undefined || resultado.met) return [];
  if (requisito.kind !== 'order') return espaciosDeReferencia(desafio, requisito.acceptedCardIds);
  if (resultado.failureReason !== 'wrong-order') return [];
  return espaciosDelJugador(desafio, evaluacion.acceptedPlacements, [
    ...requisito.beforeCardIds,
    ...requisito.afterCardIds,
  ]);
}

/** Reparte los errores del motor entre los espacios del tablero, los generales y los sobrantes. */
export function agruparErrores(
  errores: readonly ExplainedError[],
  desafio: Challenge,
  evaluacion: EvaluationResult,
): ErroresDelTablero {
  const porEspacio = new Map<string, ExplainedError[]>();
  const generales: ExplainedError[] = [];
  for (const error of errores) {
    const espacios = espaciosDelError(error, desafio, evaluacion);
    if (espacios.length === 0) generales.push(error);
    for (const slotId of espacios)
      porEspacio.set(slotId, [...(porEspacio.get(slotId) ?? []), error]);
  }
  const sobrantes = errores.filter((error) => error.kind === 'unnecessary-card');
  return { porEspacio, generales, sobrantes };
}

/** Nombre visible de un espacio: su `label` o, si no tiene, su número de paso. */
export function nombreDelEspacio(desafio: Challenge, slotId: string): string {
  const indice = desafio.slots.findIndex((espacio) => espacio.id === slotId);
  const espacio = desafio.slots[indice];
  if (espacio === undefined) return slotId;
  return espacio.label ?? TEXTOS.paso(indice + 1);
}

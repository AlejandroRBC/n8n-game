import type { Placements } from '../types/board.ts';
import type { Challenge, OrderRequirement } from '../types/challenge.ts';
import type { EvaluationResult, RequirementResult } from './evaluationTypes.ts';

/** Texto que se añade al error de la carta que falta para nombrar los órdenes agrupados. */
const MENSAJES = {
  ordenesPendientes: (descripciones: readonly string[]) =>
    ` Sin esa carta tampoco se pudo comprobar: ${descripciones
      .map((d) => `«${d.replace(/\.$/, '')}»`)
      .join(' y ')}.`,
} as const;

/** Espacios donde está colocada alguna de `cardIds`; vacío si ninguna está en el tablero. */
export function slotsHolding(placements: Placements, cardIds: readonly string[]): string[] {
  return Object.entries(placements)
    .filter(([, cardId]) => cardIds.includes(cardId))
    .map(([slotId]) => slotId);
}

/**
 * Regla de cascada: si falta una carta requerida, los órdenes que la mencionan no se pueden
 * comprobar (`RequirementResult.blockedBy`). No generan error propio: se agrupan en el error
 * de la carta que falta (de requisito o de sustitución), que los menciona tras su
 * `failureMessage`. Un orden bloqueado por varias cartas va al primero de sus requisitos.
 * Los órdenes incorrectos con todas sus cartas presentes (`wrong-order`) no se agrupan nunca.
 * Solo agrupa mensajes: los órdenes siguen sin cumplirse y la puntuación no cambia.
 */
export function ordenesAgrupados(evaluation: EvaluationResult): Map<string, RequirementResult[]> {
  const grupos = new Map<string, RequirementResult[]>();
  for (const result of evaluation.requirements) {
    const destino = result.blockedBy?.[0];
    if (destino !== undefined) grupos.set(destino, [...(grupos.get(destino) ?? []), result]);
  }
  return grupos;
}

/** Mensaje de un requisito sin carta, seguido de los órdenes que no se pudieron comprobar. */
export function conOrdenes(mensaje: string, ordenes: readonly RequirementResult[]): string {
  if (ordenes.length === 0) return mensaje;
  return mensaje + MENSAJES.ordenesPendientes(ordenes.map((o) => o.description));
}

/**
 * Requisitos de contenido o condición sin carta que piden alguna carta ausente de un orden
 * no comprobable (ver `RequirementResult.blockedBy`).
 */
export function requisitosQueLoBloquean(
  challenge: Challenge,
  requirement: OrderRequirement,
  placements: Placements,
  sinCarta: ReadonlySet<string>,
): string[] {
  const ausentes = [requirement.beforeCardIds, requirement.afterCardIds]
    .filter((ids) => slotsHolding(placements, ids).length === 0)
    .flat();
  return challenge.evaluation.requirements
    .filter(
      (r) =>
        r.kind !== 'order' &&
        sinCarta.has(r.id) &&
        r.acceptedCardIds.some((id) => ausentes.includes(id)),
    )
    .map((r) => r.id);
}

/** Añade `blockedBy` a los órdenes no comprobables. No cambia `met` ni `failureReason`. */
export function marcarDependencias(
  challenge: Challenge,
  results: RequirementResult[],
  placements: Placements,
): RequirementResult[] {
  const sinCarta = new Set(
    results.filter((r) => r.failureReason === 'missing-card').map((r) => r.requirementId),
  );
  return results.map((result, indice) => {
    const requirement = challenge.evaluation.requirements[indice];
    if (requirement?.kind !== 'order' || result.failureReason !== 'missing-order-cards') {
      return result;
    }
    const blockedBy = requisitosQueLoBloquean(challenge, requirement, placements, sinCarta);
    return blockedBy.length === 0 ? result : { ...result, blockedBy };
  });
}

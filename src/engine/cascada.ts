import type { Placements } from '../types/board.ts';
import type { Challenge, Requirement } from '../types/challenge.ts';
import type { EvaluationResult, PlacedCard, RequirementResult } from './evaluationTypes.ts';

/** Texto que se añade al error de la carta que falta para nombrar los requisitos agrupados. */
/** Enumeración en español: «a», «a y b», «a, b y c». */
function enumerar(elementos: readonly string[]): string {
  if (elementos.length <= 1) return elementos.join('');
  return `${elementos.slice(0, -1).join(', ')} y ${elementos.at(-1) ?? ''}`;
}

const MENSAJES = {
  ordenesPendientes: (descripciones: readonly string[]) =>
    ` Sin esa carta tampoco se pudo comprobar: ${enumerar(
      descripciones.map((d) => `«${d.replace(/\.$/, '')}»`),
    )}.`,
} as const;

/** Espacios donde está colocada alguna de `cardIds`; vacío si ninguna está en el tablero. */
export function slotsHolding(placements: Placements, cardIds: readonly string[]): string[] {
  return Object.entries(placements)
    .filter(([, cardId]) => cardIds.includes(cardId))
    .map(([slotId]) => slotId);
}

/**
 * Cartas de las que depende un requisito, en grupos: el requisito no se puede comprobar si
 * de algún grupo no hay ninguna carta colocada. `null` si no depende de otras cartas
 * (contenido y condición se evalúan por sí mismos).
 * - Orden: [cartas "antes", cartas "después"].
 * - Rama y resultado: [condiciones que abren la rama, cartas aceptadas].
 */
export function cartasDeLasQueDepende(requirement: Requirement): string[][] | null {
  switch (requirement.kind) {
    case 'order':
      return [requirement.beforeCardIds, requirement.afterCardIds];
    case 'rama':
    case 'resultado':
      return [requirement.conditionCardIds, requirement.acceptedCardIds];
    default:
      return null;
  }
}

/** Cartas de los grupos de `cartasDeLasQueDepende` de los que no hay ninguna colocada. */
export function cartasAusentes(requirement: Requirement, placements: Placements): string[] {
  return (cartasDeLasQueDepende(requirement) ?? [])
    .filter((ids) => slotsHolding(placements, ids).length === 0)
    .flat();
}

/**
 * Regla de cascada: si falta una carta requerida, los requisitos de orden, rama y resultado
 * que la mencionan no se pueden comprobar (`RequirementResult.blockedBy`). No generan error
 * propio: se agrupan en el error de la carta que falta (de requisito o de sustitución), que
 * los menciona tras su `failureMessage`. Un requisito bloqueado por varias cartas va al
 * primero de sus bloqueantes, en el orden de la lista de requisitos.
 * Los fallos con todas las cartas presentes (`wrong-order`, `wrong-branch`,
 * `not-at-branch-end`) no se agrupan nunca.
 * Solo agrupa mensajes: los requisitos siguen sin cumplirse y la puntuación no cambia.
 */
export function ordenesAgrupados(evaluation: EvaluationResult): Map<string, RequirementResult[]> {
  const grupos = new Map<string, RequirementResult[]>();
  for (const result of evaluation.requirements) {
    const destino = result.blockedBy?.[0];
    if (destino !== undefined) grupos.set(destino, [...(grupos.get(destino) ?? []), result]);
  }
  return grupos;
}

/** Mensaje de un requisito sin carta, seguido de los requisitos que no se pudieron comprobar. */
export function conOrdenes(mensaje: string, ordenes: readonly RequirementResult[]): string {
  if (ordenes.length === 0) return mensaje;
  return mensaje + MENSAJES.ordenesPendientes(ordenes.map((o) => o.description));
}

/**
 * Requisitos sin carta (`missing-card`) que piden alguna carta ausente de un requisito no
 * comprobable (ver `RequirementResult.blockedBy`). Un requisito de orden nunca bloquea.
 */
export function requisitosQueLoBloquean(
  challenge: Challenge,
  requirement: Requirement,
  placements: Placements,
  sinCarta: ReadonlySet<string>,
): string[] {
  const ausentes = cartasAusentes(requirement, placements);
  return challenge.evaluation.requirements
    .filter(
      (r) =>
        r.kind !== 'order' &&
        r.id !== requirement.id &&
        sinCarta.has(r.id) &&
        r.acceptedCardIds.some((id) => ausentes.includes(id)),
    )
    .map((r) => r.id);
}

/** Añade `blockedBy` a los requisitos no comprobables. No cambia `met` ni `failureReason`. */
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
    if (requirement === undefined || result.failureReason !== 'missing-order-cards') {
      return result;
    }
    const blockedBy = requisitosQueLoBloquean(challenge, requirement, placements, sinCarta);
    return blockedBy.length === 0 ? result : { ...result, blockedBy };
  });
}

/**
 * Carta sobrante candidata a sustitución: innecesaria, rechazada por categoría incompatible
 * o de resultado en la rama equivocada (`requirementId` es entonces el de ese resultado).
 */
export interface Sobrante extends PlacedCard {
  incompatible: boolean;
  requirementId?: string;
}

/** Una sustitución une un requisito sin carta con la carta sobrante que ocupa su espacio. */
export interface Sustitucion {
  requisito: RequirementResult;
  sobrante: Sobrante;
}

/** Resultados en la rama equivocada que no forman parte de un intercambio. */
function resultadosMalUbicados(evaluation: EvaluationResult): Sobrante[] {
  return evaluation.requirements
    .filter(
      (r) =>
        r.kind === 'resultado' && r.failureReason === 'wrong-branch' && r.crossedWith === undefined,
    )
    .flatMap((r) =>
      r.slotIds.flatMap((slotId) => {
        const cardId = evaluation.acceptedPlacements[slotId];
        return cardId === undefined
          ? []
          : [{ slotId, cardId, incompatible: false, requirementId: r.requirementId }];
      }),
    );
}

function sobrantesDe(evaluation: EvaluationResult): Sobrante[] {
  return [
    ...evaluation.unnecessaryCards.map((p) => ({ ...p, incompatible: false })),
    ...evaluation.rejectedPlacements
      .filter((r) => r.reason === 'incompatible-category')
      .map(({ slotId, cardId }) => ({ slotId, cardId, incompatible: true })),
    ...resultadosMalUbicados(evaluation),
  ];
}

/**
 * Regla de sustitución: si una carta sobrante ocupa el espacio de una carta requerida que
 * falta, el jugador cometió un solo error (puso una carta en lugar de otra), así que se
 * explica con un único error de sustitución en vez de dos (requisito + carta sobrante).
 *
 * - Requisito: no cumplido por `missing-card`. Su espacio es el de la referencia
 *   (`RequirementResult.slotIds`).
 * - Carta sobrante: innecesaria, rechazada por categoría incompatible, o de resultado en la
 *   rama equivocada sin intercambio (su requisito se agrupa en la sustitución). Las repetidas
 *   y las inexistentes conservan su propio error.
 * - Cada requisito y cada carta participan en una sola sustitución, en el orden de los requisitos.
 * - Solo agrupa mensajes: la evaluación y la puntuación (penalización incluida) no cambian.
 */
export function findSubstitutions(evaluation: EvaluationResult): Sustitucion[] {
  const libres = sobrantesDe(evaluation);
  const sustituciones: Sustitucion[] = [];
  for (const requisito of evaluation.requirements) {
    if (requisito.kind === 'order' || requisito.failureReason !== 'missing-card') continue;
    const indice = libres.findIndex((s) => requisito.slotIds.includes(s.slotId));
    const [sobrante] = indice === -1 ? [] : libres.splice(indice, 1);
    if (sobrante !== undefined) sustituciones.push({ requisito, sobrante });
  }
  return sustituciones;
}

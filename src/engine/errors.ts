import type { Placements } from '../types/board.ts';
import type { Card } from '../types/card.ts';
import type { Challenge, Requirement } from '../types/challenge.ts';
import type {
  EvaluationResult,
  PlacedCard,
  RejectedPlacement,
  RequirementResult,
} from './evaluationTypes.ts';

export type ExplainedErrorKind =
  'requirement' | 'unnecessary-card' | 'duplicated-card' | 'incompatible-card' | 'unknown-card';

export interface ExplainedError {
  kind: ExplainedErrorKind;
  message: string;
  /** Solo en errores de requisito. */
  requirementId?: string;
  /** Solo en errores de requisito: espacios relacionados (ver `RequirementResult.slotIds`). */
  slotIds?: string[];
  /** Solo en errores asociados a una carta colocada. */
  slotId?: string;
  cardId?: string;
}

/** Textos de los errores que no provienen del `failureMessage` de un requisito. */
const MENSAJES = {
  ordenSinCartas: (descripcion: string) =>
    `No se pudo comprobar el orden («${descripcion}») porque falta colocar alguna de sus cartas.`,
  innecesaria: (nombre: string) =>
    `Incorporaste «${nombre}», que no es necesaria para cumplir el objetivo.`,
  repetida: (nombre: string) =>
    `Colocaste «${nombre}» más de una vez. Cada carta solo puede usarse una vez en el tablero.`,
  incompatible: (nombre: string) =>
    `«${nombre}» no corresponde a ese espacio: cada espacio acepta solo cartas de su categoría.`,
  desconocida: (cardId: string) => `La carta «${cardId}» no existe en el catálogo.`,
} as const;

/** Ids de carta que menciona un requisito (contenido u orden). */
export function requirementCardIds(requirement: Requirement): string[] {
  return requirement.kind === 'order'
    ? [...requirement.beforeCardIds, ...requirement.afterCardIds]
    : requirement.acceptedCardIds;
}

/**
 * Detecta cartas colocadas más de una vez. La primera aparición, en el orden de
 * `challenge.slots`, cuenta como válida; se devuelven las apariciones siguientes.
 */
export function findDuplicatedPlacements(
  challenge: Challenge,
  placements: Placements,
): PlacedCard[] {
  const vistas = new Set<string>();
  const repetidas: PlacedCard[] = [];
  for (const slot of challenge.slots) {
    const cardId = placements[slot.id];
    if (cardId === undefined) continue;
    if (vistas.has(cardId)) repetidas.push({ slotId: slot.id, cardId });
    else vistas.add(cardId);
  }
  return repetidas;
}

/**
 * Detecta cartas colocadas que ningún requisito menciona. Los triggers quedan fuera:
 * un trigger equivocado ya se explica con el requisito de trigger no cumplido.
 */
export function findUnnecessaryCards(
  challenge: Challenge,
  placements: Placements,
  cardsById: ReadonlyMap<string, Card>,
): PlacedCard[] {
  const necesarias = new Set(challenge.evaluation.requirements.flatMap(requirementCardIds));
  return challenge.slots.flatMap((slot) => {
    const cardId = placements[slot.id];
    if (cardId === undefined || necesarias.has(cardId)) return [];
    if (cardsById.get(cardId)?.category === 'trigger') return [];
    return [{ slotId: slot.id, cardId }];
  });
}

function requirementError(result: RequirementResult): ExplainedError[] {
  if (result.met) return [];
  const message =
    result.failureReason === 'missing-order-cards'
      ? MENSAJES.ordenSinCartas(result.description)
      : (result.failureMessage ?? result.description);
  return [
    { kind: 'requirement', message, requirementId: result.requirementId, slotIds: result.slotIds },
  ];
}

function rejectedError(
  rejected: RejectedPlacement,
  cardsById: ReadonlyMap<string, Card>,
): ExplainedError {
  const { slotId, cardId } = rejected;
  const card = cardsById.get(cardId);
  if (rejected.reason === 'unknown-card' || card === undefined) {
    return { kind: 'unknown-card', message: MENSAJES.desconocida(cardId), slotId, cardId };
  }
  if (rejected.reason === 'duplicated') {
    return { kind: 'duplicated-card', message: MENSAJES.repetida(card.name), slotId, cardId };
  }
  return { kind: 'incompatible-card', message: MENSAJES.incompatible(card.name), slotId, cardId };
}

/** Convierte una evaluación en la lista de errores explicados que verá el jugador. */
export function buildErrors(
  evaluation: EvaluationResult,
  cardsById: ReadonlyMap<string, Card>,
): ExplainedError[] {
  const deRequisitos = evaluation.requirements.flatMap(requirementError);
  const innecesarias = evaluation.unnecessaryCards.map(({ slotId, cardId }): ExplainedError => ({
    kind: 'unnecessary-card',
    message: MENSAJES.innecesaria(cardsById.get(cardId)?.name ?? cardId),
    slotId,
    cardId,
  }));
  const rechazadas = evaluation.rejectedPlacements.map((r) => rejectedError(r, cardsById));
  return [...deRequisitos, ...innecesarias, ...rechazadas];
}

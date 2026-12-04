import type { Placements } from '../types/board.ts';
import type { Card } from '../types/card.ts';
import type { Challenge, Requirement } from '../types/challenge.ts';
import type {
  EvaluationResult,
  PlacedCard,
  RejectedPlacement,
  RequirementResult,
} from './evaluationTypes.ts';
import { conOrdenes, ordenesAgrupados } from './cascada.ts';

export type ExplainedErrorKind =
  | 'requirement'
  | 'substitution'
  | 'unnecessary-card'
  | 'duplicated-card'
  | 'incompatible-card'
  | 'unknown-card';

export interface ExplainedError {
  kind: ExplainedErrorKind;
  message: string;
  /** Solo en errores de requisito y de sustitución. */
  requirementId?: string;
  /** Errores de requisito y de sustitución: espacios relacionados (ver `RequirementResult.slotIds`). */
  slotIds?: string[];
  /** Requisitos de orden no comprobables cuyo error se agrupó en este (ver `buildErrors`). */
  groupedRequirementIds?: string[];
  /** Solo en errores asociados a una carta colocada (incluida la sustitución). */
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
  sustitucion: (nombre: string, incompatible: boolean, motivo: string) =>
    `Pusiste «${nombre}» donde iba una carta necesaria${
      incompatible ? ', y además no es de la categoría de ese espacio' : ''
    }. ${motivo}`,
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

function agrupacion(ordenes: readonly RequirementResult[]): Partial<ExplainedError> {
  return ordenes.length === 0 ? {} : { groupedRequirementIds: ordenes.map((o) => o.requirementId) };
}

function requirementError(
  result: RequirementResult,
  ordenes: readonly RequirementResult[],
): ExplainedError[] {
  if (result.met) return [];
  const message =
    result.failureReason === 'missing-order-cards'
      ? MENSAJES.ordenSinCartas(result.description)
      : conOrdenes(result.failureMessage ?? result.description, ordenes);
  return [
    {
      kind: 'requirement',
      message,
      requirementId: result.requirementId,
      slotIds: result.slotIds,
      ...agrupacion(ordenes),
    },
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

/** Carta sobrante candidata a sustitución: innecesaria o de categoría incompatible. */
interface Sobrante extends PlacedCard {
  incompatible: boolean;
}

/** Una sustitución une un requisito sin carta con la carta sobrante que ocupa su espacio. */
interface Sustitucion {
  requisito: RequirementResult;
  sobrante: Sobrante;
}

function sobrantesDe(evaluation: EvaluationResult): Sobrante[] {
  return [
    ...evaluation.unnecessaryCards.map((p) => ({ ...p, incompatible: false })),
    ...evaluation.rejectedPlacements
      .filter((r) => r.reason === 'incompatible-category')
      .map(({ slotId, cardId }) => ({ slotId, cardId, incompatible: true })),
  ];
}

/**
 * Regla de sustitución: si una carta sobrante ocupa el espacio de una carta requerida que
 * falta, el jugador cometió un solo error (puso una carta en lugar de otra), así que se
 * explica con un único error de sustitución en vez de dos (requisito + carta sobrante).
 *
 * - Requisito: de contenido o condición, no cumplido por `missing-card`. Su espacio es el
 *   de la referencia (`RequirementResult.slotIds`).
 * - Carta sobrante: innecesaria o rechazada por categoría incompatible. Las repetidas y las
 *   inexistentes conservan su propio error.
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

function substitutionError(
  { requisito, sobrante }: Sustitucion,
  ordenes: readonly RequirementResult[],
  cardsById: ReadonlyMap<string, Card>,
): ExplainedError {
  const nombre = cardsById.get(sobrante.cardId)?.name ?? sobrante.cardId;
  const motivo = conOrdenes(requisito.failureMessage ?? requisito.description, ordenes);
  return {
    kind: 'substitution',
    message: MENSAJES.sustitucion(nombre, sobrante.incompatible, motivo),
    requirementId: requisito.requirementId,
    slotIds: requisito.slotIds,
    ...agrupacion(ordenes),
    slotId: sobrante.slotId,
    cardId: sobrante.cardId,
  };
}

/** Convierte una evaluación en la lista de errores explicados que verá el jugador. */
export function buildErrors(
  evaluation: EvaluationResult,
  cardsById: ReadonlyMap<string, Card>,
): ExplainedError[] {
  const sustituciones = new Map(
    findSubstitutions(evaluation).map((s) => [s.requisito.requirementId, s]),
  );
  const espaciosAgrupados = new Set([...sustituciones.values()].map((s) => s.sobrante.slotId));
  const agrupados = ordenesAgrupados(evaluation);
  const deRequisitos = evaluation.requirements.flatMap((r) => {
    if (r.blockedBy !== undefined) return [];
    const ordenes = agrupados.get(r.requirementId) ?? [];
    const sustitucion = sustituciones.get(r.requirementId);
    return sustitucion === undefined
      ? requirementError(r, ordenes)
      : [substitutionError(sustitucion, ordenes, cardsById)];
  });
  const innecesarias = evaluation.unnecessaryCards
    .filter(({ slotId }) => !espaciosAgrupados.has(slotId))
    .map(({ slotId, cardId }): ExplainedError => ({
      kind: 'unnecessary-card',
      message: MENSAJES.innecesaria(cardsById.get(cardId)?.name ?? cardId),
      slotId,
      cardId,
    }));
  const rechazadas = evaluation.rejectedPlacements
    .filter((r) => r.reason !== 'incompatible-category' || !espaciosAgrupados.has(r.slotId))
    .map((r) => rejectedError(r, cardsById));
  return [...deRequisitos, ...innecesarias, ...rechazadas];
}

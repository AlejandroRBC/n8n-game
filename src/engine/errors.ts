import type { Placements } from '../types/board.ts';
import type { Card } from '../types/card.ts';
import type { Challenge, Requirement } from '../types/challenge.ts';
import type {
  EvaluationResult,
  PlacedCard,
  RejectedPlacement,
  RequirementResult,
} from './evaluationTypes.ts';
import {
  cartasDeLasQueDepende,
  conOrdenes,
  findSubstitutions,
  ordenesAgrupados,
  type Sustitucion,
} from './cascada.ts';

export { findSubstitutions };

export type ExplainedErrorKind =
  | 'requirement'
  | 'substitution'
  | 'swap'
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
  ramaSinCartas: (descripcion: string) =>
    `No se pudo comprobar «${descripcion.replace(/\.$/, '')}» porque falta colocar alguna de sus cartas.`,
  innecesaria: (nombre: string) =>
    `Incorporaste «${nombre}», que no es necesaria para cumplir el objetivo.`,
  repetida: (nombre: string) =>
    `Colocaste «${nombre}» más de una vez. Cada carta solo puede usarse una vez en el tablero.`,
  incompatible: (nombre: string) =>
    `«${nombre}» no corresponde a ese espacio: cada espacio acepta solo cartas de su categoría.`,
  desconocida: (cardId: string) => `La carta «${cardId}» no existe en el catálogo.`,
  cruzados: (nombre: string, espacio: string) =>
    ` Están cruzados: ${nombre} debe ir en ${espacio} y viceversa.`,
  sustitucion: (nombre: string, incompatible: boolean, motivo: string) =>
    `Pusiste «${nombre}» donde iba una carta necesaria${
      incompatible ? ', y además no es de la categoría de ese espacio' : ''
    }. ${motivo}`,
} as const;

/** Ids de carta que menciona un requisito, incluidas las cartas de las que depende. */
export function requirementCardIds(requirement: Requirement): string[] {
  if (requirement.kind === 'order')
    return [...requirement.beforeCardIds, ...requirement.afterCardIds];
  return cartasDeLasQueDepende(requirement)?.flat() ?? requirement.acceptedCardIds;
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

function agrupacion(
  ordenes: readonly RequirementResult[],
  otros: readonly string[] = [],
): Partial<ExplainedError> {
  const ids = [...otros, ...ordenes.map((o) => o.requirementId)];
  return ids.length === 0 ? {} : { groupedRequirementIds: ids };
}

function requirementError(
  result: RequirementResult,
  ordenes: readonly RequirementResult[],
): ExplainedError[] {
  if (result.met) return [];
  const message =
    result.failureReason === 'missing-order-cards'
      ? (result.kind === 'order' ? MENSAJES.ordenSinCartas : MENSAJES.ramaSinCartas)(
          result.description,
        )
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
    ...agrupacion(ordenes, sobrante.requirementId === undefined ? [] : [sobrante.requirementId]),
    slotId: sobrante.slotId,
    cardId: sobrante.cardId,
  };
}

/**
 * Regla de intercambio: dos resultados cruzados (`RequirementResult.crossedWith`) se explican
 * con un único error, en el lugar del primero de la lista: su `failureMessage` más la frase
 * de cruce. El segundo queda agrupado en él. La puntuación no cambia.
 */
function swapError(
  primero: RequirementResult,
  ordenes: readonly RequirementResult[],
  evaluation: EvaluationResult,
  cardsById: ReadonlyMap<string, Card>,
): ExplainedError[] {
  const cruce = primero.crossedWith;
  if (cruce === undefined) return [];
  const segundo = evaluation.requirements.find((r) => r.requirementId === cruce.requirementId);
  const cardId = evaluation.acceptedPlacements[primero.slotIds[0] ?? ''] ?? '';
  const nombre = cardsById.get(cardId)?.name ?? cardId;
  const motivo = conOrdenes(primero.failureMessage ?? primero.description, ordenes);
  return [
    {
      kind: 'swap',
      message: motivo + MENSAJES.cruzados(nombre, cruce.slotLabel),
      requirementId: primero.requirementId,
      slotIds: [...primero.slotIds, ...(segundo?.slotIds ?? [])],
      ...agrupacion(ordenes, [cruce.requirementId]),
    },
  ];
}

/** Requisitos que no generan error propio porque se explican dentro de otro. */
function absorbidos(evaluation: EvaluationResult, sustituciones: readonly Sustitucion[]) {
  const ids = new Set(sustituciones.flatMap((s) => s.sobrante.requirementId ?? []));
  const orden = evaluation.requirements.map((r) => r.requirementId);
  for (const r of evaluation.requirements) {
    const pareja = r.crossedWith?.requirementId;
    if (pareja !== undefined && orden.indexOf(pareja) < orden.indexOf(r.requirementId)) {
      ids.add(r.requirementId);
    }
  }
  return ids;
}

/** Convierte una evaluación en la lista de errores explicados que verá el jugador. */
export function buildErrors(
  evaluation: EvaluationResult,
  cardsById: ReadonlyMap<string, Card>,
): ExplainedError[] {
  const lista = findSubstitutions(evaluation);
  const sustituciones = new Map(lista.map((s) => [s.requisito.requirementId, s]));
  const espaciosAgrupados = new Set(lista.map((s) => s.sobrante.slotId));
  const ocultos = absorbidos(evaluation, lista);
  const agrupados = ordenesAgrupados(evaluation);
  const deRequisitos = evaluation.requirements.flatMap((r) => {
    if (r.blockedBy !== undefined || ocultos.has(r.requirementId)) return [];
    const ordenes = agrupados.get(r.requirementId) ?? [];
    const sustitucion = sustituciones.get(r.requirementId);
    if (sustitucion !== undefined) return [substitutionError(sustitucion, ordenes, cardsById)];
    if (r.crossedWith !== undefined) return swapError(r, ordenes, evaluation, cardsById);
    return requirementError(r, ordenes);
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

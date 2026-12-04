import type { Placements, Slot } from '../types/board.ts';
import type { Card } from '../types/card.ts';
import type {
  Challenge,
  ConditionRequirement,
  ContentRequirement,
  OrderRequirement,
  Requirement,
} from '../types/challenge.ts';
import { marcarDependencias } from './cascada.ts';
import { isCategoryCompatible } from './compatibility.ts';
import { findDuplicatedPlacements, findUnnecessaryCards } from './errors.ts';
import type {
  EvaluationResult,
  FailureReason,
  RejectedPlacement,
  RequirementResult,
  Solution,
} from './evaluationTypes.ts';

/** slotId → espacios alcanzables siguiendo `connectsTo` (sin incluirse a sí mismo salvo ciclo). */
type Reachability = ReadonlyMap<string, ReadonlySet<string>>;

function buildReachability(slots: readonly Slot[]): Reachability {
  const siguientes = new Map(slots.map((slot) => [slot.id, slot.connectsTo]));
  const alcance = new Map<string, Set<string>>();
  for (const slot of slots) {
    const visitados = new Set<string>();
    const pendientes = [...slot.connectsTo];
    for (let id = pendientes.pop(); id !== undefined; id = pendientes.pop()) {
      if (visitados.has(id)) continue;
      visitados.add(id);
      pendientes.push(...(siguientes.get(id) ?? []));
    }
    alcance.set(slot.id, visitados);
  }
  return alcance;
}

/**
 * Separa las colocaciones válidas de las rechazadas (carta inexistente, categoría
 * incompatible o carta repetida). Solo se consideran los espacios del desafío.
 */
function sanitizePlacements(
  challenge: Challenge,
  solution: Solution,
  cardsById: ReadonlyMap<string, Card>,
): { accepted: Placements; rejected: RejectedPlacement[] } {
  const compatibles: Placements = {};
  const rejected: RejectedPlacement[] = [];
  for (const slot of challenge.slots) {
    const cardId = solution[slot.id];
    if (cardId === undefined) continue;
    const card = cardsById.get(cardId);
    if (card === undefined) rejected.push({ slotId: slot.id, cardId, reason: 'unknown-card' });
    else if (!isCategoryCompatible(slot, card)) {
      rejected.push({ slotId: slot.id, cardId, reason: 'incompatible-category' });
    } else compatibles[slot.id] = cardId;
  }
  const repetidas = findDuplicatedPlacements(challenge, compatibles);
  const slotsRepetidos = new Set(repetidas.map((repetida) => repetida.slotId));
  const accepted: Placements = Object.fromEntries(
    Object.entries(compatibles).filter(([slotId]) => !slotsRepetidos.has(slotId)),
  );
  rejected.push(...repetidas.map((repetida) => ({ ...repetida, reason: 'duplicated' as const })));
  return { accepted, rejected };
}

function slotsHolding(placements: Placements, cardIds: readonly string[]): string[] {
  return Object.entries(placements)
    .filter(([, cardId]) => cardIds.includes(cardId))
    .map(([slotId]) => slotId);
}

function evaluateContent(
  requirement: ContentRequirement,
  placements: Placements,
): FailureReason | null {
  return slotsHolding(placements, requirement.acceptedCardIds).length > 0 ? null : 'missing-card';
}

/** Se cumple si algún espacio con una carta "antes" alcanza a uno con una carta "después". */
function evaluateOrder(
  requirement: OrderRequirement,
  placements: Placements,
  reachability: Reachability,
): FailureReason | null {
  const antes = slotsHolding(placements, requirement.beforeCardIds);
  const despues = slotsHolding(placements, requirement.afterCardIds);
  if (antes.length === 0 || despues.length === 0) return 'missing-order-cards';
  const ordenado = antes.some((origen) =>
    despues.some((destino) => reachability.get(origen)?.has(destino) === true),
  );
  return ordenado ? null : 'wrong-order';
}

/** Si algún otro espacio del flujo lleva hasta `slotId` (es decir, no inicia el workflow). */
function tieneEspacioAnterior(slotId: string, reachability: Reachability): boolean {
  return [...reachability].some(([origen, alcance]) => origen !== slotId && alcance.has(slotId));
}

/**
 * Condición requerida: alguna carta aceptada está colocada en un espacio con un espacio
 * anterior en el flujo. Si solo aparece al inicio del flujo, el orden es incorrecto.
 */
function evaluateCondition(
  requirement: ConditionRequirement,
  placements: Placements,
  reachability: Reachability,
): FailureReason | null {
  const espacios = slotsHolding(placements, requirement.acceptedCardIds);
  if (espacios.length === 0) return 'missing-card';
  return espacios.some((slotId) => tieneEspacioAnterior(slotId, reachability))
    ? null
    : 'wrong-order';
}

function evaluarSegunTipo(
  requirement: Requirement,
  placements: Placements,
  reachability: Reachability,
): FailureReason | null {
  switch (requirement.kind) {
    case 'order':
      return evaluateOrder(requirement, placements, reachability);
    case 'condition':
      return evaluateCondition(requirement, placements, reachability);
    default:
      return evaluateContent(requirement, placements);
  }
}

/**
 * Espacios donde la solución de referencia pone alguna de `cardIds`, en el orden del tablero.
 * Solo sirve para señalar dónde se esperaba una carta: la evaluación nunca usa la referencia.
 */
function espaciosDeReferencia(challenge: Challenge, cardIds: readonly string[]): string[] {
  return challenge.slots
    .filter((slot) => cardIds.includes(challenge.referenceSolution[slot.id] ?? ''))
    .map((slot) => slot.id);
}

/** Espacios relacionados con un requisito evaluado (ver `RequirementResult.slotIds`). */
function espaciosDelRequisito(
  challenge: Challenge,
  requirement: Requirement,
  placements: Placements,
  failureReason: FailureReason | null,
): string[] {
  if (requirement.kind !== 'order') {
    return failureReason !== 'missing-card'
      ? slotsHolding(placements, requirement.acceptedCardIds)
      : espaciosDeReferencia(challenge, requirement.acceptedCardIds);
  }
  const { beforeCardIds, afterCardIds } = requirement;
  if (failureReason !== 'missing-order-cards') {
    return slotsHolding(placements, [...beforeCardIds, ...afterCardIds]);
  }
  const ausentes = [beforeCardIds, afterCardIds]
    .filter((ids) => slotsHolding(placements, ids).length === 0)
    .flat();
  return espaciosDeReferencia(challenge, ausentes);
}

function evaluateRequirement(
  challenge: Challenge,
  requirement: Requirement,
  placements: Placements,
  reachability: Reachability,
): RequirementResult {
  const failureReason = evaluarSegunTipo(requirement, placements, reachability);
  const base = {
    requirementId: requirement.id,
    kind: requirement.kind,
    description: requirement.description,
    slotIds: espaciosDelRequisito(challenge, requirement, placements, failureReason),
  };
  if (failureReason === null) return { ...base, met: true };
  return { ...base, met: false, failureReason, failureMessage: requirement.failureMessage };
}

/**
 * Evalúa la solución contra los requisitos funcionales del desafío (no contra
 * `referenceSolution`), por lo que acepta soluciones alternativas válidas.
 * Pura y determinista.
 */
export function validateSolution(
  challenge: Challenge,
  solution: Solution,
  cardsById: ReadonlyMap<string, Card>,
): EvaluationResult {
  const { accepted, rejected } = sanitizePlacements(challenge, solution, cardsById);
  const reachability = buildReachability(challenge.slots);
  const requirements = marcarDependencias(
    challenge,
    challenge.evaluation.requirements.map((requirement) =>
      evaluateRequirement(challenge, requirement, accepted, reachability),
    ),
    accepted,
  );
  const unnecessaryCards = findUnnecessaryCards(challenge, accepted, cardsById);
  const isCorrect =
    requirements.every((result) => result.met) &&
    unnecessaryCards.length === 0 &&
    rejected.length === 0;
  return {
    requirements,
    acceptedPlacements: accepted,
    rejectedPlacements: rejected,
    unnecessaryCards,
    isCorrect,
  };
}

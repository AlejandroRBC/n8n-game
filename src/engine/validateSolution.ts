import type { Placements } from '../types/board.ts';
import type { Card } from '../types/card.ts';
import type {
  Challenge,
  ConditionRequirement,
  ContentRequirement,
  OrderRequirement,
  Requirement,
} from '../types/challenge.ts';
import { cartasAusentes, marcarDependencias, slotsHolding } from './cascada.ts';
import { isCategoryCompatible } from './compatibility.ts';
import { findDuplicatedPlacements, findUnnecessaryCards } from './errors.ts';
import type {
  EvaluationResult,
  FailureReason,
  RejectedPlacement,
  RequirementResult,
  Solution,
} from './evaluationTypes.ts';
import { buildReachability, tieneEspacioAnterior, type Reachability } from './grafo.ts';
import { evaluateBranch, marcarCruces } from './ramas.ts';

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
  challenge: Challenge,
  requirement: Requirement,
  placements: Placements,
  reachability: Reachability,
): FailureReason | null {
  switch (requirement.kind) {
    case 'order':
      return evaluateOrder(requirement, placements, reachability);
    case 'condition':
      return evaluateCondition(requirement, placements, reachability);
    case 'rama':
    case 'resultado':
      return evaluateBranch(requirement, challenge, placements, reachability);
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
  if (failureReason === 'missing-order-cards') {
    return espaciosDeReferencia(challenge, cartasAusentes(requirement, placements));
  }
  if (requirement.kind === 'order') {
    return slotsHolding(placements, [...requirement.beforeCardIds, ...requirement.afterCardIds]);
  }
  return failureReason === 'missing-card'
    ? espaciosDeReferencia(challenge, requirement.acceptedCardIds)
    : slotsHolding(placements, requirement.acceptedCardIds);
}

function evaluateRequirement(
  challenge: Challenge,
  requirement: Requirement,
  placements: Placements,
  reachability: Reachability,
): RequirementResult {
  const failureReason = evaluarSegunTipo(challenge, requirement, placements, reachability);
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
  const evaluados = challenge.evaluation.requirements.map((requirement) =>
    evaluateRequirement(challenge, requirement, accepted, reachability),
  );
  const requirements = marcarCruces(
    challenge,
    marcarDependencias(challenge, evaluados, accepted),
    accepted,
    reachability,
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

import type { Placements } from '../types/board.ts';
import type { BranchRequirement, Challenge, ResultRequirement } from '../types/challenge.ts';
import { slotsHolding } from './cascada.ts';
import type { FailureReason, RequirementResult } from './evaluationTypes.ts';
import { esFinal, espaciosDeRama, type Reachability } from './grafo.ts';

/** Si algún requisito de contenido o condición pide alguna de `cardIds`. */
function otroRequisitoLaPide(challenge: Challenge, cardIds: readonly string[]): boolean {
  return challenge.evaluation.requirements.some(
    (r) =>
      (r.kind === 'trigger' || r.kind === 'action' || r.kind === 'condition') &&
      r.acceptedCardIds.some((id) => cardIds.includes(id)),
  );
}

/** Espacios de la rama `branch` de los espacios de condición que tienen una condición aceptada. */
function ramaDe(
  requirement: BranchRequirement | ResultRequirement,
  challenge: Challenge,
  placements: Placements,
  reachability: Reachability,
): Set<string> {
  const condiciones = challenge.slots.filter((slot) =>
    requirement.conditionCardIds.includes(placements[slot.id] ?? ''),
  );
  return new Set(
    condiciones.flatMap((c) => [...espaciosDeRama(c, requirement.branch, reachability)]),
  );
}

/** Espacios con una carta aceptada que están dentro de la rama de alguna condición aceptada. */
function espaciosEnLaRama(
  requirement: BranchRequirement | ResultRequirement,
  challenge: Challenge,
  placements: Placements,
  reachability: Reachability,
): string[] {
  const rama = ramaDe(requirement, challenge, placements, reachability);
  return slotsHolding(placements, requirement.acceptedCardIds).filter((id) => rama.has(id));
}

/**
 * Evalúa un requisito de rama o de resultado:
 * 1. Sin carta aceptada: `missing-card` si ningún requisito de contenido o condición pide esa
 *    carta (el error es de este requisito); si no, `missing-order-cards` (se agrupa en cascada).
 * 2. Sin condición aceptada colocada: `missing-order-cards`. Sin condición no hay ramas.
 * 3. La carta no está en la rama `branch`: `wrong-branch`.
 * 4. Solo para resultado: la carta está en la rama pero no al final: `not-at-branch-end`.
 */
export function evaluateBranch(
  requirement: BranchRequirement | ResultRequirement,
  challenge: Challenge,
  placements: Placements,
  reachability: Reachability,
): FailureReason | null {
  const conCarta = slotsHolding(placements, requirement.acceptedCardIds);
  if (conCarta.length === 0) {
    return otroRequisitoLaPide(challenge, requirement.acceptedCardIds)
      ? 'missing-order-cards'
      : 'missing-card';
  }
  if (slotsHolding(placements, requirement.conditionCardIds).length === 0) {
    return 'missing-order-cards';
  }
  const enRama = espaciosEnLaRama(requirement, challenge, placements, reachability);
  if (enRama.length === 0) return 'wrong-branch';
  if (requirement.kind === 'rama') return null;
  return enRama.some((slotId) => esFinal(slotId, reachability)) ? null : 'not-at-branch-end';
}

type Cruce = NonNullable<RequirementResult['crossedWith']>;

/**
 * Detecta resultados cruzados: dos resultados en la rama equivocada (`wrong-branch`) cuya
 * carta está, cada una, en la rama del otro. Añade `crossedWith` a ambos; los empareja en el
 * orden de la lista de requisitos y cada uno participa en un solo cruce. No cambia `met` ni
 * `failureReason`: solo sirve para explicar el intercambio con un único error.
 */
export function marcarCruces(
  challenge: Challenge,
  results: RequirementResult[],
  placements: Placements,
  reachability: Reachability,
): RequirementResult[] {
  const resultados = challenge.evaluation.requirements.filter(
    (r): r is ResultRequirement => r.kind === 'resultado',
  );
  const mal = results.filter((r) => r.kind === 'resultado' && r.failureReason === 'wrong-branch');
  const ramas = new Map(
    resultados.map((r) => [r.id, ramaDe(r, challenge, placements, reachability)]),
  );
  const cruce = (slotIds: readonly string[], rama: ReadonlySet<string> | undefined) =>
    slotIds.find((id) => rama?.has(id) === true);
  const nombre = (slotId: string) => challenge.slots.find((s) => s.id === slotId)?.label ?? slotId;
  const cruces = new Map<string, Cruce>();
  for (const [i, a] of mal.entries()) {
    for (const b of mal.slice(i + 1)) {
      if (cruces.has(a.requirementId) || cruces.has(b.requirementId)) continue;
      const deAEnB = cruce(a.slotIds, ramas.get(b.requirementId));
      const deBEnA = cruce(b.slotIds, ramas.get(a.requirementId));
      if (deAEnB === undefined || deBEnA === undefined) continue;
      const hacia = (requirementId: string, slotId: string) => ({
        requirementId,
        slotId,
        slotLabel: nombre(slotId),
      });
      cruces.set(a.requirementId, hacia(b.requirementId, deBEnA));
      cruces.set(b.requirementId, hacia(a.requirementId, deAEnB));
    }
  }
  return results.map((r) => {
    const crossedWith = cruces.get(r.requirementId);
    return crossedWith === undefined ? r : { ...r, crossedWith };
  });
}

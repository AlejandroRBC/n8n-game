import { cardsById } from '../../src/data/cards/index.ts';
import type { Placements } from '../../src/types/board.ts';
import type { Category } from '../../src/types/card.ts';
import type { Challenge, OrderRequirement } from '../../src/types/challenge.ts';

/** Construye, a partir de la solución de referencia, las soluciones de prueba de un desafío. */

function categoria(cardId: string): Category | undefined {
  return cardsById.get(cardId)?.category;
}

function slotsDeCategoria(challenge: Challenge, category: Category): string[] {
  return challenge.slots.filter((s) => s.allowedCategory === category).map((s) => s.id);
}

function slotConCarta(solucion: Placements, cardIds: readonly string[]): string {
  const entrada = Object.entries(solucion).find(([, cardId]) => cardIds.includes(cardId));
  if (entrada === undefined)
    throw new Error(`Ninguna carta de ${cardIds.join(', ')} está colocada`);
  return entrada[0];
}

function sin(solucion: Placements, slotIds: readonly string[]): Placements {
  return Object.fromEntries(Object.entries(solucion).filter(([id]) => !slotIds.includes(id)));
}

function primero<T>(lista: readonly T[], que: string): T {
  const [elemento] = lista;
  if (elemento === undefined) throw new Error(`El desafío no tiene ${que}`);
  return elemento;
}

export function correcta(challenge: Challenge): Placements {
  return { ...challenge.referenceSolution };
}

export function sinTrigger(challenge: Challenge): Placements {
  return sin(correcta(challenge), slotsDeCategoria(challenge, 'trigger'));
}

/** Quita la carta del primer requisito de acción. Devuelve la solución y el id del requisito. */
export function sinAccion(challenge: Challenge): { solucion: Placements; requisito: string } {
  const requisito = primero(
    challenge.evaluation.requirements.filter((r) => r.kind === 'action'),
    'requisitos de acción',
  );
  if (requisito.kind === 'order') throw new Error('inalcanzable');
  const ref = correcta(challenge);
  return {
    solucion: sin(ref, [slotConCarta(ref, requisito.acceptedCardIds)]),
    requisito: requisito.id,
  };
}

/** Intercambia las cartas del primer requisito de orden. */
export function ordenInvertido(challenge: Challenge): { solucion: Placements; requisito: string } {
  const requisito = primero(
    challenge.evaluation.requirements.filter((r): r is OrderRequirement => r.kind === 'order'),
    'requisitos de orden',
  );
  const ref = correcta(challenge);
  const a = slotConCarta(ref, requisito.beforeCardIds);
  const b = slotConCarta(ref, requisito.afterCardIds);
  return { solucion: { ...ref, [a]: ref[b] ?? '', [b]: ref[a] ?? '' }, requisito: requisito.id };
}

/** Sustituye la última acción de la referencia por un distractor de acción. */
export function conAccionInnecesaria(challenge: Challenge): {
  solucion: Placements;
  cardId: string;
} {
  const distractor = primero(
    challenge.distractorCardIds.filter((id) => categoria(id) === 'action'),
    'distractores de acción',
  );
  const slot = slotsDeCategoria(challenge, 'action').at(-1) ?? '';
  return { solucion: { ...correcta(challenge), [slot]: distractor }, cardId: distractor };
}

/** Repite la carta del primer espacio de acción en el último espacio de acción. */
export function conCartaRepetida(challenge: Challenge): { solucion: Placements; slotId: string } {
  const slots = slotsDeCategoria(challenge, 'action');
  const origen = primero(slots, 'espacios de acción');
  const destino = slots.at(-1) ?? '';
  const ref = correcta(challenge);
  return { solucion: { ...ref, [destino]: ref[origen] ?? '' }, slotId: destino };
}

/** Coloca un trigger disponible en el último espacio de acción. */
export function conCartaIncompatible(challenge: Challenge): {
  solucion: Placements;
  slotId: string;
} {
  const trigger = primero(
    challenge.availableCardIds.filter((id) => categoria(id) === 'trigger'),
    'triggers disponibles',
  );
  const slotId = slotsDeCategoria(challenge, 'action').at(-1) ?? '';
  return { solucion: { ...correcta(challenge), [slotId]: trigger }, slotId };
}

/** Todas las soluciones posibles: cada espacio vacío o con cualquier carta disponible. */
export function todasLasSoluciones(challenge: Challenge): Placements[] {
  const opciones: (string | undefined)[] = [undefined, ...challenge.availableCardIds];
  return challenge.slots.reduce<Placements[]>(
    (parciales, slot) =>
      parciales.flatMap((parcial) =>
        opciones.map((cardId) =>
          cardId === undefined ? parcial : { ...parcial, [slot.id]: cardId },
        ),
      ),
    [{}],
  );
}

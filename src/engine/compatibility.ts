import type { Slot } from '../types/board.ts';
import type { Card } from '../types/card.ts';

/** Un espacio solo acepta cartas de su `allowedCategory`. */
export function isCategoryCompatible(slot: Slot, card: Card): boolean {
  return slot.allowedCategory === card.category;
}

/**
 * Indica si `card` puede soltarse en `slot`: categoría compatible y carta no usada ya.
 *
 * `placedCardIds` son las cartas que quedan en el tablero sin contar la que se mueve:
 * al mover una carta de un espacio a otro, quien llama debe excluirla de su origen.
 */
export function canPlaceCard(
  slot: Slot,
  card: Card,
  placedCardIds: ReadonlySet<string> | readonly string[],
): boolean {
  const yaColocada =
    'has' in placedCardIds ? placedCardIds.has(card.id) : placedCardIds.includes(card.id);
  return isCategoryCompatible(slot, card) && !yaColocada;
}

import type { Category } from './card.ts';

export interface SlotPosition {
  row: number;
  col: number;
}

export interface Slot {
  id: string;
  allowedCategory: Category;
  required: boolean;
  position: SlotPosition;
  /** Ids de los espacios siguientes (soporta ramificación). */
  connectsTo: string[];
  /** Condición de la conexión, p. ej. "verdadero" / "falso". */
  connectionCondition?: string;
}

/** Cartas colocadas en el tablero: slotId → cardId. Un espacio = una carta. */
export type Placements = Record<string, string>;

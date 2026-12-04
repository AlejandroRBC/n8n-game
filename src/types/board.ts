import type { Category } from './card.ts';

export interface SlotPosition {
  row: number;
  col: number;
}

/** Etiqueta de cada salida de un espacio de condición. */
export type EtiquetaRama = 'verdadero' | 'falso';

export interface Slot {
  id: string;
  /** Nombre visible del espacio (p. ej. en los errores de resultados). No debe dar pistas. */
  label?: string;
  allowedCategory: Category;
  required: boolean;
  position: SlotPosition;
  /** Ids de los espacios siguientes (soporta ramificación). */
  connectsTo: string[];
  /**
   * Solo en espacios de condición con dos salidas: id del espacio destino → etiqueta de la
   * salida que lleva a él. Cada destino debe estar en `connectsTo`.
   * TODO(decisión pendiente): modelo definitivo de las ramificaciones (documento, sección 15, punto 7).
   */
  connectionCondition?: Partial<Record<string, EtiquetaRama>>;
}

/** Cartas colocadas en el tablero: slotId → cardId. Un espacio = una carta. */
export type Placements = Record<string, string>;

import type { EtiquetaRama, Slot } from '../../types/board.ts';

/** `derecha`: mismo renglón; `abajo-derecha`: el destino está un renglón más abajo. */
export type FormaConexion = 'derecha' | 'abajo-derecha';

/** Conexión dibujable entre dos espacios de la rejilla (columnas impares: espacios). */
export interface Conexion {
  destinoId: string;
  forma: FormaConexion;
  /** Celda de la rejilla CSS (base 1) donde va la flecha. */
  fila: number;
  columna: number;
  /** Etiqueta de la salida, solo en las salidas de un espacio de condición. */
  etiqueta?: EtiquetaRama;
}

/**
 * Conexiones de `espacio` que la rejilla sabe dibujar: hacia la columna siguiente, en el mismo
 * renglón o en el de abajo. Solo presentación: la evaluación usa el grafo del motor.
 */
export function conexionesDe(espacio: Slot, espacios: readonly Slot[]): Conexion[] {
  return espacio.connectsTo.flatMap((destinoId): Conexion[] => {
    const destino = espacios.find((otro) => otro.id === destinoId);
    if (destino === undefined) return [];
    const bajada = destino.position.row - espacio.position.row;
    if (destino.position.col !== espacio.position.col + 1 || (bajada !== 0 && bajada !== 1)) {
      return [];
    }
    const etiqueta = espacio.connectionCondition?.[destinoId];
    return [
      {
        destinoId,
        forma: bajada === 0 ? 'derecha' : 'abajo-derecha',
        fila: destino.position.row + 1,
        columna: espacio.position.col * 2 + 2,
        ...(etiqueta === undefined ? {} : { etiqueta }),
      },
    ];
  });
}

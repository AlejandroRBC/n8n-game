import type { ExplainedError } from '../../engine/errors.ts';
import type { Challenge } from '../../types/challenge.ts';
import { TEXTOS } from '../ui/textos.ts';

export interface ErroresDelTablero {
  /** slotId → errores que se marcan en ese espacio del tablero del jugador. */
  porEspacio: ReadonlyMap<string, readonly ExplainedError[]>;
  /** Errores que el motor no asocia a ningún espacio. */
  generales: ExplainedError[];
  /** Cartas colocadas que ningún requisito necesita, incluidas las sustituciones (zona de sobrantes). */
  sobrantes: ExplainedError[];
}

/**
 * Espacios a los que se refiere un error, tal como los da el motor: `slotIds` en los
 * errores de requisito y `slotId` en los errores de carta.
 */
export function espaciosDelError(error: ExplainedError): string[] {
  if (error.slotIds !== undefined) return error.slotIds;
  return error.slotId === undefined ? [] : [error.slotId];
}

/** Reparte los errores del motor entre los espacios del tablero, los generales y los sobrantes. */
export function agruparErrores(errores: readonly ExplainedError[]): ErroresDelTablero {
  const porEspacio = new Map<string, ExplainedError[]>();
  const generales: ExplainedError[] = [];
  for (const error of errores) {
    const espacios = espaciosDelError(error);
    if (espacios.length === 0) generales.push(error);
    for (const slotId of espacios) {
      porEspacio.set(slotId, [...(porEspacio.get(slotId) ?? []), error]);
    }
  }
  const sobrantes = errores.filter(
    (error) => error.kind === 'unnecessary-card' || error.kind === 'substitution',
  );
  return { porEspacio, generales, sobrantes };
}

/** Nombre visible de un espacio: su `label` o, si no tiene, su número de paso. */
export function nombreDelEspacio(desafio: Challenge, slotId: string): string {
  const indice = desafio.slots.findIndex((espacio) => espacio.id === slotId);
  const espacio = desafio.slots[indice];
  if (espacio === undefined) return slotId;
  return espacio.label ?? TEXTOS.paso(indice + 1);
}

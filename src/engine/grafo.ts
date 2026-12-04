import type { EtiquetaRama, Slot } from '../types/board.ts';

/**
 * Recorrido del grafo de conexiones del tablero. Es la única lógica de conexiones del
 * motor: la usan el orden, la condición, la rama y el resultado.
 */

/** slotId → espacios alcanzables siguiendo `connectsTo` (sin incluirse a sí mismo salvo ciclo). */
export type Reachability = ReadonlyMap<string, ReadonlySet<string>>;

export function buildReachability(slots: readonly Slot[]): Reachability {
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

/** Si algún otro espacio del flujo lleva hasta `slotId` (es decir, no inicia el workflow). */
export function tieneEspacioAnterior(slotId: string, reachability: Reachability): boolean {
  return [...reachability].some(([origen, alcance]) => origen !== slotId && alcance.has(slotId));
}

/** Si `slotId` no tiene ningún espacio posterior: es el final de su camino. */
export function esFinal(slotId: string, reachability: Reachability): boolean {
  return (reachability.get(slotId)?.size ?? 0) === 0;
}

/**
 * Espacios de la rama `etiqueta` de un espacio de condición: los destinos de esa salida
 * (según `connectionCondition`, y solo si están en `connectsTo`) y todo lo alcanzable desde ellos.
 */
export function espaciosDeRama(
  condicion: Slot,
  etiqueta: EtiquetaRama,
  reachability: Reachability,
): Set<string> {
  const destinos = Object.entries(condicion.connectionCondition ?? {})
    .filter(([destino, valor]) => valor === etiqueta && condicion.connectsTo.includes(destino))
    .map(([destino]) => destino);
  return new Set(destinos.flatMap((destino) => [destino, ...(reachability.get(destino) ?? [])]));
}

import { useEffect, useState } from 'react';

/**
 * Milisegundos desde `inicio`, calculados por diferencia con `Date.now()`.
 * El intervalo solo fuerza el refresco de la vista: no acumula ticks, así que
 * el valor es correcto aunque la pestaña pierda el foco y el navegador lo ralentice.
 * El tiempo oficial de la partida lo fija el store al validar.
 */
export function useTiempoTranscurrido(inicio: number | null, refrescoMs = 250): number {
  const [ahora, setAhora] = useState(() => Date.now());

  useEffect(() => {
    if (inicio === null) return;
    const id = window.setInterval(() => setAhora(Date.now()), refrescoMs);
    return () => window.clearInterval(id);
  }, [inicio, refrescoMs]);

  return inicio === null ? 0 : Math.max(0, ahora - inicio);
}

/** Formato de números para la pantalla de resultados (un decimal). El motor no redondea. */
const UN_DECIMAL = new Intl.NumberFormat('es', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export function formatearPuntos(puntos: number): string {
  return UN_DECIMAL.format(puntos);
}

export function formatearSegundos(ms: number): string {
  return `${UN_DECIMAL.format(ms / 1000)} s`;
}

/** Reloj mm:ss para el cronómetro en vivo (solo presentación). */
export function formatearReloj(ms: number): string {
  const totalSegundos = Math.floor(ms / 1000);
  const minutos = Math.floor(totalSegundos / 60);
  const segundos = totalSegundos % 60;
  return `${String(minutos).padStart(2, '0')}:${String(segundos).padStart(2, '0')}`;
}

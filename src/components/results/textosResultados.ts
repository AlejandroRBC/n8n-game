import type { Criterio } from './resumenPuntuacion.ts';

/** Textos visibles propios de la pantalla de resultados. */
export const TEXTOS_RESULTADOS = {
  evaluacion: 'Evaluación',
  correcto: 'Correcto',
  incorrecto: 'Incorrecto',
  requisitosAcertados: (cumplidos: number, total: number) =>
    `Acertaste ${cumplidos} de ${total} ${total === 1 ? 'requisito' : 'requisitos'}.`,
  desglose: 'Desglose de la puntuación',
  total: 'Total',
  penalizacion: (cartas: number) =>
    `Incluye una penalización por ${cartas} ${cartas === 1 ? 'carta que sobra' : 'cartas que sobran'}`,
  comparacion: 'Comparación',
  tuWorkflow: 'Tu workflow',
  espacioVacio: 'Vacío',
  marcaError: 'Revisar',
  marcaCorrecto: 'Bien',
  espacio: 'Espacio',
  sobrantes: 'Cartas que sobran',
  ordenLogico: 'Orden lógico del workflow',
} as const;

export const ETIQUETAS_CRITERIO: Record<Criterio, string> = {
  trigger: 'Trigger correcto',
  actions: 'Acciones correctas',
  order: 'Orden y lógica',
  speed: 'Rapidez',
};

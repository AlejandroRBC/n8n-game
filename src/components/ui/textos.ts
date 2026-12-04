import type { EtiquetaRama } from '../../types/board.ts';
import type { Difficulty } from '../../types/challenge.ts';

/** Textos visibles de la interfaz. El contenido pedagógico vive en `src/data/`. */
export const TEXTOS = {
  titulo: 'THE n8n GAME',
  lema: 'Construye. Conecta. Automatiza.',
  elegirDificultad: 'Elige una dificultad para empezar',
  proximamente: 'Próximamente',
  situacion: 'Situación',
  objetivo: 'Objetivo',
  requisitos: 'Requisitos',
  tablero: 'Tu workflow',
  inventario: 'Cartas disponibles',
  inventarioVacio: 'Ya colocaste todas las cartas.',
  instrucciones:
    'Arrastra cada carta a un espacio de su misma categoría. Puedes moverlas o quitarlas antes de validar. Solo tienes un intento.',
  soltarAqui: 'Suelta una carta aquí',
  quitarCarta: 'Quitar carta',
  validar: 'Validar',
  paso: (numero: number) => `Paso ${numero}`,
  salida: (etiqueta: string) => `Salida «${etiqueta}» de la comprobación`,
  aclaracionCategorias: 'Las categorías son una clasificación didáctica del juego, no de n8n.',
  resultados: 'Resultados',
  puntuacion: 'Puntuación',
  tiempo: 'Tiempo',
  dificultad: 'Dificultad',
  workflowCorrecto: '¡Workflow correcto!',
  workflowIncorrecto: 'Tu workflow tiene errores',
  sinCartas: 'No colocaste ninguna carta.',
  errores: 'Qué falló',
  sinErrores: 'No se encontraron errores.',
  solucionReferencia: 'Solución de referencia',
  explicacionN8n: 'Cómo se haría en n8n',
  cartasDeLaSolucion: 'Cartas de la solución',
  cartasNoNecesarias: 'Cartas que no hacían falta',
  nodoN8n: 'Nodo en n8n',
  funcion: 'Función',
  porQue: 'Por qué se usa',
  nuevaPartida: 'Nueva partida',
} as const;

export const ETIQUETAS_DIFICULTAD: Record<Difficulty, string> = {
  easy: 'Fácil',
  medium: 'Intermedio',
  hard: 'Difícil',
};

export const DIFICULTADES: readonly Difficulty[] = ['easy', 'medium', 'hard'];

/** Texto visible de cada salida de un espacio de condición. */
export const ETIQUETAS_RAMA: Record<EtiquetaRama, string> = {
  verdadero: 'Sí',
  falso: 'No',
};

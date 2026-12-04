import type { EvaluationResult } from '../../engine/evaluationTypes.ts';
import { scoringConfig, type ScoringConfig } from '../../engine/scoring.config.ts';
import type { ScoreResult } from '../../engine/scoring.ts';

export type Criterio = 'trigger' | 'actions' | 'order' | 'speed';

export interface FilaDesglose {
  criterio: Criterio;
  puntos: number;
  maximo: number;
}

export interface ResumenPuntuacion {
  filas: FilaDesglose[];
  total: number;
  maximo: number;
  /** Puntos restados de "acciones" y cartas que los causaron; `null` si no hubo. */
  penalizacion: { puntos: number; cartas: number } | null;
  requisitosCumplidos: number;
  requisitosTotales: number;
}

const CRITERIOS: readonly Criterio[] = ['trigger', 'actions', 'order', 'speed'];

/** Tolerancia para no mostrar penalizaciones de 0,000…1 por redondeo de coma flotante. */
const EPSILON = 1e-9;

/**
 * Puntos de acciones antes de la penalización. El motor no los expone, así que se
 * reconstruyen con la misma regla: el peso repartido entre los requisitos de acción.
 */
function accionesSinPenalizar(evaluacion: EvaluationResult, config: ScoringConfig): number {
  const deAccion = evaluacion.requirements.filter((r) => r.kind === 'action');
  if (deAccion.length === 0) return config.weights.actions;
  return (config.weights.actions * deAccion.filter((r) => r.met).length) / deAccion.length;
}

/** Datos del desglose de la pantalla de resultados. No redondea: eso lo hace la vista. */
export function resumirPuntuacion(
  puntuacion: ScoreResult,
  evaluacion: EvaluationResult,
  config: ScoringConfig = scoringConfig,
): ResumenPuntuacion {
  const filas = CRITERIOS.map((criterio) => ({
    criterio,
    puntos: puntuacion.breakdown[criterio],
    maximo: config.weights[criterio],
  }));
  const cartas = evaluacion.unnecessaryCards.length + evaluacion.rejectedPlacements.length;
  const restados = accionesSinPenalizar(evaluacion, config) - puntuacion.breakdown.actions;
  return {
    filas,
    total: puntuacion.total,
    maximo: filas.reduce((suma, fila) => suma + fila.maximo, 0),
    penalizacion: cartas > 0 && restados > EPSILON ? { puntos: restados, cartas } : null,
    requisitosCumplidos: evaluacion.requirements.filter((r) => r.met).length,
    requisitosTotales: evaluacion.requirements.length,
  };
}

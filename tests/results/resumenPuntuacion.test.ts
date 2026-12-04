import { describe, expect, it } from 'vitest';
import { resumirPuntuacion } from '../../src/components/results/resumenPuntuacion.ts';
import { cardsById } from '../../src/data/cards/index.ts';
import { studentRegistration as desafio } from '../../src/data/challenges/easy/student-registration.ts';
import { scoringConfig } from '../../src/engine/scoring.config.ts';
import { calculateScore } from '../../src/engine/scoring.ts';
import { validateSolution } from '../../src/engine/validateSolution.ts';
import type { Placements } from '../../src/types/board.ts';

function resumir(colocaciones: Placements, tiempoMs = 0) {
  const evaluacion = validateSolution(desafio, colocaciones, cardsById);
  const puntuacion = calculateScore(evaluacion, tiempoMs, desafio.difficulty);
  return { puntuacion, resumen: resumirPuntuacion(puntuacion, evaluacion) };
}

const suma = (filas: { puntos: number }[]) => filas.reduce((total, fila) => total + fila.puntos, 0);

describe('resumirPuntuacion', () => {
  it('solución correcta a tiempo: el desglose suma 100 y no hay penalización', () => {
    const { resumen } = resumir(desafio.referenceSolution);
    expect(resumen.filas.map((f) => [f.criterio, f.puntos, f.maximo])).toEqual([
      ['trigger', 20, 20],
      ['actions', 40, 40],
      ['order', 20, 20],
      ['speed', 20, 20],
    ]);
    expect(suma(resumen.filas)).toBe(100);
    expect(resumen.total).toBe(100);
    expect(resumen.maximo).toBe(100);
    expect(resumen.penalizacion).toBeNull();
    expect([resumen.requisitosCumplidos, resumen.requisitosTotales]).toEqual([4, 4]);
  });

  it('el desglose siempre suma el total del motor', () => {
    const { puntuacion, resumen } = resumir(
      { ...desafio.referenceSolution, 'slot-trigger': 'trigger-email-received' },
      75_000,
    );
    expect(suma(resumen.filas)).toBeCloseTo(puntuacion.total, 10);
    expect([resumen.requisitosCumplidos, resumen.requisitosTotales]).toEqual([3, 4]);
  });

  it('una carta innecesaria muestra la penalización aplicada a acciones', () => {
    const { resumen } = resumir({ ...desafio.referenceSolution, 'slot-email': 'action-query-api' });
    expect(resumen.penalizacion).toEqual({
      puntos: scoringConfig.unnecessaryCardPenalty,
      cartas: 1,
    });
    expect(resumen.filas.find((f) => f.criterio === 'actions')?.puntos).toBe(
      scoringConfig.weights.actions / 2 - scoringConfig.unnecessaryCardPenalty,
    );
  });

  it('sin puntos de acciones que restar, no se muestra penalización', () => {
    const { resumen } = resumir({
      'slot-trigger': 'trigger-form-received',
      'slot-email': 'action-query-api',
    });
    expect(resumen.filas.find((f) => f.criterio === 'actions')?.puntos).toBe(0);
    expect(resumen.penalizacion).toBeNull();
  });

  it('solución vacía: 0 de 4 requisitos', () => {
    const { resumen } = resumir({});
    expect([resumen.requisitosCumplidos, resumen.requisitosTotales]).toEqual([0, 4]);
    expect(resumen.total).toBe(0);
  });
});

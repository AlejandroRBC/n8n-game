import { describe, expect, it } from 'vitest';
import {
  agruparErrores,
  espaciosDelError,
  nombreDelEspacio,
} from '../../src/components/results/erroresPorEspacio.ts';
import { cardsById } from '../../src/data/cards/index.ts';
import { studentRegistration as desafio } from '../../src/data/challenges/easy/student-registration.ts';
import { buildErrors } from '../../src/engine/errors.ts';
import { validateSolution } from '../../src/engine/validateSolution.ts';
import type { Placements } from '../../src/types/board.ts';

function agrupar(colocaciones: Placements) {
  const evaluacion = validateSolution(desafio, colocaciones, cardsById);
  const errores = buildErrors(evaluacion, cardsById);
  return { evaluacion, errores, grupos: agruparErrores(errores, desafio, evaluacion) };
}

const espaciosCon = (grupos: ReturnType<typeof agrupar>['grupos']) => [...grupos.porEspacio.keys()];

describe('agruparErrores', () => {
  it('sin errores en la solución correcta', () => {
    const { grupos } = agrupar(desafio.referenceSolution);
    expect(grupos.porEspacio.size).toBe(0);
    expect(grupos.generales).toEqual([]);
    expect(grupos.sobrantes).toEqual([]);
  });

  it('un trigger equivocado marca el espacio del trigger con el failureMessage', () => {
    const { grupos } = agrupar({
      ...desafio.referenceSolution,
      'slot-trigger': 'trigger-email-received',
    });
    expect(espaciosCon(grupos)).toEqual(['slot-trigger']);
    expect(grupos.porEspacio.get('slot-trigger')?.map((e) => e.requirementId)).toEqual([
      'req-trigger-form',
    ]);
    expect(grupos.porEspacio.get('slot-trigger')?.[0]?.message).toContain('formulario recibido');
  });

  it('una carta innecesaria va a sobrantes y marca su espacio', () => {
    const { grupos } = agrupar({
      ...desafio.referenceSolution,
      'slot-email': 'action-query-api',
    });
    expect(grupos.sobrantes.map((e) => e.cardId)).toEqual(['action-query-api']);
    const enEspacio = grupos.porEspacio.get('slot-email')?.map((e) => e.kind);
    expect(enEspacio).toEqual(['requirement', 'unnecessary-card']);
    // El orden sin sus cartas no tiene espacio propio.
    expect(grupos.generales.map((e) => e.requirementId)).toEqual(['req-order-save-before-email']);
  });

  it('un orden invertido marca los dos espacios del jugador implicados', () => {
    const { grupos } = agrupar({
      'slot-trigger': 'trigger-form-received',
      'slot-save': 'action-send-email',
      'slot-email': 'action-save-info',
    });
    expect(espaciosCon(grupos).sort()).toEqual(['slot-email', 'slot-save']);
    expect(grupos.generales).toEqual([]);
  });

  it('una solución vacía marca cada espacio de la referencia', () => {
    const { grupos } = agrupar({});
    expect(espaciosCon(grupos).sort()).toEqual(['slot-email', 'slot-save', 'slot-trigger']);
    expect(grupos.generales).toHaveLength(1);
  });

  it('un error con slotId se asigna directamente a ese espacio', () => {
    const { evaluacion } = agrupar(desafio.referenceSolution);
    const error = { kind: 'duplicated-card' as const, message: 'x', slotId: 'slot-save' };
    expect(espaciosDelError(error, desafio, evaluacion)).toEqual(['slot-save']);
  });
});

describe('nombreDelEspacio', () => {
  it('usa el label del espacio', () => {
    expect(nombreDelEspacio(desafio, 'slot-trigger')).toBe('Inicio del workflow');
  });

  it('sin label, usa el número de paso; con un id desconocido, el id', () => {
    const sinEtiquetas = {
      ...desafio,
      slots: desafio.slots.map((espacio) => ({ ...espacio, label: undefined })),
    };
    expect(nombreDelEspacio(sinEtiquetas, 'slot-save')).toBe('Paso 2');
    expect(nombreDelEspacio(desafio, 'no-existe')).toBe('no-existe');
  });
});

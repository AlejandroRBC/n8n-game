import { describe, expect, it } from 'vitest';
import { canPlaceCard, isCategoryCompatible } from '../../src/engine/compatibility.ts';
import {
  buildErrors,
  findDuplicatedPlacements,
  findUnnecessaryCards,
} from '../../src/engine/errors.ts';
import { validateSolution } from '../../src/engine/validateSolution.ts';
import type { Card } from '../../src/types/card.ts';
import { cartas, desafio, espacio } from './desafioSintetico.ts';

describe('compatibility', () => {
  const slotAccion = espacio('s', 'action', []);
  const a = cartas.get('a') as Card;

  it('acepta una carta de la categoría del espacio que no está colocada', () => {
    expect(canPlaceCard(slotAccion, a, [])).toBe(true);
    expect(canPlaceCard(slotAccion, a, new Set(['b']))).toBe(true);
  });

  it('rechaza una categoría distinta', () => {
    expect(isCategoryCompatible(slotAccion, cartas.get('t1') as Card)).toBe(false);
    expect(canPlaceCard(slotAccion, cartas.get('t1') as Card, [])).toBe(false);
  });

  it('rechaza una carta ya colocada (array o Set)', () => {
    expect(canPlaceCard(slotAccion, a, ['a'])).toBe(false);
    expect(canPlaceCard(slotAccion, a, new Set(['a']))).toBe(false);
  });
});

describe('validateSolution', () => {
  it('acepta una solución alternativa válida (otro trigger, otra rama)', () => {
    const r = validateSolution(desafio, { s0: 't2', s1: 'a', s3: 'b' }, cartas);
    expect(r.isCorrect).toBe(true);
  });

  it('evalúa el orden por el grafo, no por la posición: ramas hermanas no están ordenadas', () => {
    const r = validateSolution(desafio, { s0: 't1', s2: 'a', s3: 'b' }, cartas);
    expect(r.requirements.find((x) => x.requirementId === 'ro')?.failureReason).toBe('wrong-order');
  });

  it('distingue orden sin cartas de orden incorrecto', () => {
    const r = validateSolution(desafio, { s0: 't1', s1: 'a' }, cartas);
    expect(r.requirements.find((x) => x.requirementId === 'ro')?.failureReason).toBe(
      'missing-order-cards',
    );
  });

  it('tolera ciclos en el grafo de conexiones', () => {
    const ciclico = {
      ...desafio,
      slots: [
        espacio('s0', 'trigger', ['s1']),
        espacio('s1', 'action', ['s2']),
        espacio('s2', 'action', ['s1']),
      ],
    };
    const r = validateSolution(ciclico, { s0: 't1', s1: 'a', s2: 'b' }, cartas);
    expect(r.requirements.every((x) => x.met)).toBe(true);
  });

  it('ignora espacios ajenos al desafío y rechaza cartas inexistentes', () => {
    const r = validateSolution(desafio, { otro: 'a', s3: 'no-existe' }, cartas);
    expect(r.acceptedPlacements).toEqual({});
    expect(r.rejectedPlacements).toEqual([
      { slotId: 's3', cardId: 'no-existe', reason: 'unknown-card' },
    ]);
  });

  it('no modifica la solución recibida', () => {
    const solucion = { s0: 't1', s1: 'a', s2: 'a' };
    validateSolution(desafio, solucion, cartas);
    expect(solucion).toEqual({ s0: 't1', s1: 'a', s2: 'a' });
  });
});

describe('errors', () => {
  it('findDuplicatedPlacements conserva la primera aparición según el orden de los espacios', () => {
    expect(findDuplicatedPlacements(desafio, { s3: 'a', s1: 'a' })).toEqual([
      { slotId: 's3', cardId: 'a' },
    ]);
  });

  it('findUnnecessaryCards ignora triggers y cartas mencionadas por requisitos', () => {
    expect(findUnnecessaryCards(desafio, { s0: 'tz', s1: 'a', s3: 'x' }, cartas)).toEqual([
      { slotId: 's3', cardId: 'x' },
    ]);
  });

  it('agrupa el orden no comprobable en el error de la carta que falta, tras su failureMessage', () => {
    const r = validateSolution(desafio, { s0: 't1', s1: 'a', s2: 'no-existe' }, cartas);
    expect(r.requirements.find((x) => x.requirementId === 'ro')?.blockedBy).toEqual(['rb']);
    const mensajes = buildErrors(r, cartas);
    const deB = mensajes.find((e) => e.requirementId === 'rb');
    expect(deB?.message.startsWith('fb ')).toBe(true);
    expect(deB?.message).toContain('«a antes que b»');
    expect(deB?.groupedRequirementIds).toEqual(['ro']);
    expect(mensajes.some((e) => e.requirementId === 'ro')).toBe(false);
    expect(mensajes.find((e) => e.kind === 'unknown-card')?.cardId).toBe('no-existe');
  });

  it('sin requisito de carta que lo bloquee, el orden no comprobable conserva su mensaje', () => {
    const soloOrden = {
      ...desafio,
      evaluation: {
        requirements: desafio.evaluation.requirements.filter((x) => x.id !== 'rb'),
      },
    };
    const r = validateSolution(soloOrden, { s0: 't1', s1: 'a' }, cartas);
    expect(r.requirements.find((x) => x.requirementId === 'ro')?.blockedBy).toBeUndefined();
    const orden = buildErrors(r, cartas).find((e) => e.requirementId === 'ro');
    expect(orden?.message).toContain('No se pudo comprobar el orden («a antes que b»)');
  });

  it('una carta incompatible que no sustituye a nada conserva su error', () => {
    const r = validateSolution(desafio, { s0: 't1', s1: 'a', s2: 't2', s3: 'b' }, cartas);
    expect(buildErrors(r, cartas).map((e) => e.kind)).toEqual(['incompatible-card']);
  });
});

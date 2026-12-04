import { describe, expect, it } from 'vitest';
import { cards, cardsById } from '../../src/data/cards/index.ts';
import { challenges } from '../../src/data/challenges/index.ts';
import { n8nEquivalencesById } from '../../src/data/n8n-equivalences.ts';
import { validateSolution } from '../../src/engine/validateSolution.ts';
import type { Challenge, Requirement } from '../../src/types/challenge.ts';

/** Ids de carta que aparecen en los requisitos de un desafío. */
function cardIdsOfRequirement(requirement: Requirement): string[] {
  return requirement.kind === 'order'
    ? [...requirement.beforeCardIds, ...requirement.afterCardIds]
    : requirement.acceptedCardIds;
}

function referencedCardIds(challenge: Challenge): string[] {
  return [
    ...challenge.availableCardIds,
    ...challenge.distractorCardIds,
    ...Object.values(challenge.referenceSolution),
    ...challenge.evaluation.requirements.flatMap(cardIdsOfRequirement),
  ];
}

describe('catálogo de cartas', () => {
  it('no repite ids de carta', () => {
    expect(cardsById.size).toBe(cards.length);
  });

  it.each(cards.map((card) => [card.id, card] as const))(
    'la carta %s tiene una equivalencia en n8n',
    (_id, card) => {
      expect(n8nEquivalencesById.has(card.n8nEquivalence)).toBe(true);
    },
  );
});

describe('catálogo de desafíos', () => {
  it('hay al menos un desafío fácil y uno intermedio', () => {
    expect(challenges.some((c) => c.difficulty === 'easy')).toBe(true);
    expect(challenges.some((c) => c.difficulty === 'medium')).toBe(true);
  });
});

describe.each(challenges.map((challenge) => [challenge.id, challenge] as const))(
  'desafío %s',
  (_id, challenge) => {
    it('solo referencia cartas que existen en el catálogo', () => {
      const faltantes = referencedCardIds(challenge).filter((id) => !cardsById.has(id));
      expect(faltantes).toEqual([]);
    });

    it('los distractores forman parte de las cartas disponibles', () => {
      for (const id of challenge.distractorCardIds) {
        expect(challenge.availableCardIds).toContain(id);
      }
    });

    it('cada espacio tiene al menos una carta compatible disponible', () => {
      for (const slot of challenge.slots) {
        const compatibles = challenge.availableCardIds.filter(
          (id) => cardsById.get(id)?.category === slot.allowedCategory,
        );
        expect(compatibles.length, `espacio ${slot.id}`).toBeGreaterThan(0);
      }
    });

    it('los espacios conectan solo con espacios existentes', () => {
      const ids = new Set(challenge.slots.map((slot) => slot.id));
      for (const slot of challenge.slots) {
        for (const destino of slot.connectsTo) {
          expect(ids.has(destino), `${slot.id} → ${destino}`).toBe(true);
        }
      }
    });

    it('ningún distractor satisface un requisito', () => {
      const aceptadas = new Set(challenge.evaluation.requirements.flatMap(cardIdsOfRequirement));
      for (const id of challenge.distractorCardIds) {
        expect(aceptadas.has(id), `distractor ${id}`).toBe(false);
      }
    });

    it('ningún distractor cumple un requisito al colocarlo en el tablero', () => {
      // Cada distractor, solo o junto a los demás, en cada espacio donde cabe.
      for (const slot of challenge.slots) {
        for (const distractor of challenge.distractorCardIds) {
          const r = validateSolution(challenge, { [slot.id]: distractor }, cardsById);
          expect(r.requirements.filter((x) => x.met).map((x) => x.requirementId)).toEqual([]);
        }
      }
    });

    it('la solución de referencia usa cartas de la categoría de cada espacio', () => {
      for (const slot of challenge.slots) {
        const cardId = challenge.referenceSolution[slot.id];
        expect(cardId, `espacio ${slot.id}`).toBeDefined();
        expect(cardsById.get(cardId ?? '')?.category).toBe(slot.allowedCategory);
      }
    });

    it('la solución de referencia usa solo cartas disponibles y no distractores', () => {
      for (const cardId of Object.values(challenge.referenceSolution)) {
        expect(challenge.availableCardIds).toContain(cardId);
        expect(challenge.distractorCardIds).not.toContain(cardId);
      }
    });

    it('cada requisito de contenido se cumple con la solución de referencia', () => {
      const usadas = new Set(Object.values(challenge.referenceSolution));
      for (const requirement of challenge.evaluation.requirements) {
        if (requirement.kind === 'order') continue;
        const cumplido = requirement.acceptedCardIds.some((id) => usadas.has(id));
        expect(cumplido, requirement.id).toBe(true);
      }
    });
  },
);

import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { useState } from 'react';
import Board from '../components/board/Board.tsx';
import ChallengeBrief from '../components/board/ChallengeBrief.tsx';
import Card from '../components/cards/Card.tsx';
import CardInventory from '../components/cards/CardInventory.tsx';
import { TEXTOS } from '../components/ui/textos.ts';
import Timer from '../components/ui/Timer.tsx';
import { cardsById } from '../data/cards/index.ts';
import { challengeOf, useGameStore } from '../store/gameStore.ts';
import { selectCanValidate } from '../store/selectors.ts';
import type { Card as CardModel } from '../types/card.ts';

/** Distancia mínima antes de iniciar el arrastre, para que los clics en botones no arrastren. */
const DISTANCIA_ACTIVACION_PX = 5;

/** Pantalla del desafío: enunciado, tablero, inventario, cronómetro y validación única. */
function ChallengeScreen() {
  const desafio = useGameStore(challengeOf);
  const colocaciones = useGameStore((s) => s.placements);
  const inicio = useGameStore((s) => s.startedAt);
  const puedeValidar = useGameStore(selectCanValidate);
  const placeCard = useGameStore((s) => s.placeCard);
  const removeCard = useGameStore((s) => s.removeCard);
  const validate = useGameStore((s) => s.validate);
  const [cartaArrastrada, setCartaArrastrada] = useState<CardModel | null>(null);

  const sensores = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: DISTANCIA_ACTIVACION_PX } }),
  );

  if (desafio === undefined) return null;

  const alEmpezar = ({ active }: DragStartEvent) => {
    setCartaArrastrada(cardsById.get(String(active.id)) ?? null);
  };

  // Los espacios incompatibles están deshabilitados, y el store vuelve a comprobarlo:
  // una carta rechazada no se coloca y vuelve a su lugar.
  const alSoltar = ({ active, over }: DragEndEvent) => {
    setCartaArrastrada(null);
    if (over !== null) placeCard(String(over.id), String(active.id));
  };

  return (
    <DndContext
      sensors={sensores}
      onDragStart={alEmpezar}
      onDragEnd={alSoltar}
      onDragCancel={() => setCartaArrastrada(null)}
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-6 p-6">
        <header className="flex items-center justify-between gap-4">
          <p className="max-w-2xl text-sm text-slate-600">{TEXTOS.instrucciones}</p>
          <div className="flex items-center gap-3">
            <Timer inicio={inicio} />
            <button
              type="button"
              disabled={!puedeValidar}
              onClick={() => validate(Date.now())}
              className="rounded-lg bg-slate-900 px-6 py-3 text-lg font-semibold text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {TEXTOS.validar}
            </button>
          </div>
        </header>

        <ChallengeBrief desafio={desafio} />

        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">{TEXTOS.tablero}</h2>
          <Board
            espacios={desafio.slots}
            colocaciones={colocaciones}
            cartaArrastrada={cartaArrastrada}
            onQuitar={removeCard}
          />
          <p className="text-xs text-slate-500">{TEXTOS.aclaracionCategorias}</p>
        </section>

        <CardInventory />
      </div>

      {/* Sin animación de soltado: mientras dura, dnd-kit no deja iniciar otro arrastre. */}
      <DragOverlay dropAnimation={null}>
        {cartaArrastrada && <Card carta={cartaArrastrada} />}
      </DragOverlay>
    </DndContext>
  );
}

export default ChallengeScreen;

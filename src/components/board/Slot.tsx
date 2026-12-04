import { useDroppable } from '@dnd-kit/core';
import { X } from 'lucide-react';
import type { Slot as SlotModel } from '../../types/board.ts';
import type { Card as CardModel } from '../../types/card.ts';
import DraggableCard from '../cards/DraggableCard.tsx';
import CategoryBadge from '../ui/CategoryBadge.tsx';
import { CATEGORIAS } from '../ui/categorias.ts';
import { TEXTOS } from '../ui/textos.ts';

interface Props {
  espacio: SlotModel;
  numero: number;
  carta: CardModel | undefined;
  /** `null` si no se arrastra nada; si no, si la carta arrastrada cabe aquí (según el motor). */
  acepta: boolean | null;
  onQuitar: (slotId: string) => void;
}

function claseResaltado(acepta: boolean | null, encima: boolean): string {
  if (acepta === null) return '';
  if (!acepta) return 'opacity-40';
  return encima ? 'ring-4 ring-slate-900' : 'ring-2 ring-slate-400';
}

/** Espacio del tablero. Un espacio = una carta. Rechaza las cartas que el motor no admite. */
function Slot({ espacio, numero, carta, acepta, onQuitar }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id: espacio.id, disabled: acepta === false });
  const { borde, fondoSuave } = CATEGORIAS[espacio.allowedCategory];

  return (
    <div
      ref={setNodeRef}
      className={`${borde} ${fondoSuave} flex min-h-56 w-52 flex-col gap-2 rounded-2xl border-2 border-dashed p-3 transition ${claseResaltado(acepta, isOver)}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-slate-700">
          {espacio.label ?? TEXTOS.paso(numero)}
        </span>
        <CategoryBadge categoria={espacio.allowedCategory} />
      </div>
      {carta === undefined ? (
        <p className="flex flex-1 items-center justify-center text-center text-sm text-slate-500">
          {TEXTOS.soltarAqui}
        </p>
      ) : (
        <div className="relative self-center">
          <DraggableCard carta={carta} />
          <button
            type="button"
            onClick={() => onQuitar(espacio.id)}
            className="absolute -top-2 -right-2 rounded-full bg-slate-800 p-1 text-white shadow hover:bg-red-600"
            aria-label={`${TEXTOS.quitarCarta}: ${carta.name}`}
            title={TEXTOS.quitarCarta}
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}

export default Slot;

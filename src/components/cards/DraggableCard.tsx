import { useDraggable } from '@dnd-kit/core';
import type { Card as CardModel } from '../../types/card.ts';
import Card from './Card.tsx';

interface Props {
  carta: CardModel;
}

/**
 * Carta arrastrable. El id de arrastre es el id de la carta: cada carta está
 * en un solo lugar a la vez (inventario o un espacio). La copia que sigue al
 * puntero la dibuja `DragOverlay` en la pantalla del desafío.
 */
function DraggableCard({ carta }: Props) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: carta.id });
  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className="cursor-grab touch-none active:cursor-grabbing"
    >
      <Card carta={carta} atenuada={isDragging} />
    </div>
  );
}

export default DraggableCard;

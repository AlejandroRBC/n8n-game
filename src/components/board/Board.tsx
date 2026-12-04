import { ArrowRight } from 'lucide-react';
import { Fragment } from 'react';
import { cardsById } from '../../data/cards/index.ts';
import { canPlaceCard } from '../../engine/compatibility.ts';
import type { Placements, Slot as SlotModel } from '../../types/board.ts';
import type { Card } from '../../types/card.ts';
import Slot from './Slot.tsx';

interface Props {
  espacios: readonly SlotModel[];
  colocaciones: Placements;
  cartaArrastrada: Card | null;
  onQuitar: (slotId: string) => void;
}

/** Hay flecha a la derecha si el espacio conecta con el de la columna siguiente en su fila. */
function conectaALaDerecha(espacio: SlotModel, espacios: readonly SlotModel[]): boolean {
  return espacios.some(
    (otro) =>
      espacio.connectsTo.includes(otro.id) &&
      otro.position.row === espacio.position.row &&
      otro.position.col === espacio.position.col + 1,
  );
}

/**
 * Si la carta arrastrada cabe en el espacio. La carta se excluye de su propio origen
 * (al moverla deja su espacio libre), igual que hace el store al colocarla.
 */
function aceptaCarta(espacio: SlotModel, carta: Card | null, colocaciones: Placements) {
  if (carta === null) return null;
  const resto = Object.values(colocaciones).filter((id) => id !== carta.id);
  return canPlaceCard(espacio, carta, resto);
}

/**
 * Tablero en rejilla según `position`. Las columnas impares son espacios y las pares,
 * flechas de conexión. Solo dibuja conexiones lineales (fila a fila); las ramificaciones
 * con conectores SVG llegan en el paso 8.
 */
function Board({ espacios, colocaciones, cartaArrastrada, onQuitar }: Props) {
  return (
    <div className="grid w-fit items-center gap-x-2 gap-y-6">
      {espacios.map((espacio, indice) => {
        const cardId = colocaciones[espacio.id];
        const fila = espacio.position.row + 1;
        const columna = espacio.position.col * 2 + 1;
        return (
          <Fragment key={espacio.id}>
            <div style={{ gridRow: fila, gridColumn: columna }}>
              <Slot
                espacio={espacio}
                numero={indice + 1}
                carta={cardId === undefined ? undefined : cardsById.get(cardId)}
                acepta={aceptaCarta(espacio, cartaArrastrada, colocaciones)}
                onQuitar={onQuitar}
              />
            </div>
            {conectaALaDerecha(espacio, espacios) && (
              <ArrowRight
                className="size-8 text-slate-400"
                style={{ gridRow: fila, gridColumn: columna + 1 }}
                aria-hidden
              />
            )}
          </Fragment>
        );
      })}
    </div>
  );
}

export default Board;

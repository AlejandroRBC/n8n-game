import { Fragment } from 'react';
import { cardsById } from '../../data/cards/index.ts';
import type { Placements } from '../../types/board.ts';
import type { Challenge } from '../../types/challenge.ts';
import Conector from '../board/Conector.tsx';
import { conexionesDe } from '../board/conexiones.ts';
import { nombreDelEspacio } from './erroresPorEspacio.ts';
import ResultSlot, { type EstadoEspacio } from './ResultSlot.tsx';

interface Props {
  titulo: string;
  desafio: Challenge;
  colocaciones: Placements;
  estadoDe: (slotId: string) => EstadoEspacio;
}

/**
 * Tablero de solo lectura, con la misma rejilla que el de juego (columnas impares:
 * espacios; pares: flechas, con "Sí" / "No" en las salidas de una condición).
 */
function ResultBoard({ titulo, desafio, colocaciones, estadoDe }: Props) {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <h3 className="font-semibold text-slate-600">{titulo}</h3>
      <div className="overflow-x-auto pb-2">
        <div className="grid w-fit items-center gap-x-2 gap-y-4">
          {desafio.slots.map((espacio) => {
            const cardId = colocaciones[espacio.id];
            const fila = espacio.position.row + 1;
            const columna = espacio.position.col * 2 + 1;
            return (
              <Fragment key={espacio.id}>
                <div style={{ gridRow: fila, gridColumn: columna }}>
                  <ResultSlot
                    espacio={espacio}
                    nombre={nombreDelEspacio(desafio, espacio.id)}
                    carta={cardId === undefined ? undefined : cardsById.get(cardId)}
                    estado={estadoDe(espacio.id)}
                  />
                </div>
                {conexionesDe(espacio, desafio.slots).map((conexion) => (
                  <Conector key={conexion.destinoId} conexion={conexion} tamanoIcono="size-6" />
                ))}
              </Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default ResultBoard;

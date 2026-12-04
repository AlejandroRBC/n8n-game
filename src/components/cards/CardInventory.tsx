import { useShallow } from 'zustand/react/shallow';
import { useGameStore } from '../../store/gameStore.ts';
import { selectAvailableCards } from '../../store/selectors.ts';
import { TEXTOS } from '../ui/textos.ts';
import DraggableCard from './DraggableCard.tsx';

/** Cartas del desafío que aún no están en el tablero. */
function CardInventory() {
  const cartas = useGameStore(useShallow(selectAvailableCards));
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">{TEXTOS.inventario}</h2>
      {cartas.length === 0 ? (
        <p className="text-sm text-slate-500">{TEXTOS.inventarioVacio}</p>
      ) : (
        <ul className="flex flex-wrap gap-3">
          {cartas.map((carta) => (
            <li key={carta.id}>
              <DraggableCard carta={carta} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default CardInventory;

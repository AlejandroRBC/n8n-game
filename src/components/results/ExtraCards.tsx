import { CircleMinus } from 'lucide-react';
import { cardsById } from '../../data/cards/index.ts';
import type { ExplainedError } from '../../engine/errors.ts';
import type { Challenge } from '../../types/challenge.ts';
import CardIcon from '../ui/CardIcon.tsx';
import CategoryBadge from '../ui/CategoryBadge.tsx';
import { nombreDelEspacio } from './erroresPorEspacio.ts';
import { TEXTOS_RESULTADOS } from './textosResultados.ts';

interface Props {
  sobrantes: readonly ExplainedError[];
  desafio: Challenge;
}

/** Zona aparte con las cartas colocadas que ningún requisito necesita, y su motivo. */
function ExtraCards({ sobrantes, desafio }: Props) {
  if (sobrantes.length === 0) return null;
  return (
    <div className="flex flex-col gap-3 rounded-xl border-2 border-dashed border-red-300 bg-red-50 p-4">
      <h3 className="flex items-center gap-2 font-semibold text-red-800">
        <CircleMinus className="size-5" aria-hidden />
        {TEXTOS_RESULTADOS.sobrantes}
      </h3>
      <ul className="flex flex-col gap-2">
        {sobrantes.map((error) => {
          const carta = error.cardId === undefined ? undefined : cardsById.get(error.cardId);
          return (
            <li
              key={`${error.slotId ?? ''}-${error.cardId ?? ''}`}
              className="flex flex-wrap items-center gap-3 rounded-lg bg-white p-3"
            >
              {carta !== undefined && (
                <span className="flex items-center gap-2 font-semibold">
                  <CardIcon nombre={carta.icon} className="size-5" />
                  {carta.name}
                  <CategoryBadge categoria={carta.category} />
                </span>
              )}
              {error.slotId !== undefined && (
                <span className="text-sm text-slate-500">
                  {TEXTOS_RESULTADOS.espacio}: {nombreDelEspacio(desafio, error.slotId)}
                </span>
              )}
              <span className="basis-full text-sm text-red-900">{error.message}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default ExtraCards;

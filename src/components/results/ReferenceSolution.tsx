import { ArrowRight } from 'lucide-react';
import { Fragment } from 'react';
import { cardsById } from '../../data/cards/index.ts';
import type { Challenge } from '../../types/challenge.ts';
import Card from '../cards/Card.tsx';
import { TEXTOS } from '../ui/textos.ts';

interface Props {
  desafio: Challenge;
}

/**
 * Solución de referencia (`referenceSolution`), en el orden de los espacios.
 * Solo se muestra: la evaluación nunca la usa. La comparación con el workflow
 * del jugador llega en el paso 6.
 */
function ReferenceSolution({ desafio }: Props) {
  const cartas = desafio.slots.flatMap((espacio) => {
    const cardId = desafio.referenceSolution[espacio.id];
    const carta = cardId === undefined ? undefined : cardsById.get(cardId);
    return carta === undefined ? [] : [{ espacioId: espacio.id, carta }];
  });

  return (
    <section className="flex flex-col gap-4 rounded-2xl bg-white p-6 shadow-sm">
      <h2 className="text-xl font-semibold">{TEXTOS.solucionReferencia}</h2>
      <div className="flex flex-wrap items-center gap-2">
        {cartas.map(({ espacioId, carta }, indice) => (
          <Fragment key={espacioId}>
            {indice > 0 && <ArrowRight className="size-6 text-slate-400" aria-hidden />}
            <Card carta={carta} />
          </Fragment>
        ))}
      </div>
      <p className="text-slate-700">{desafio.explanation}</p>
    </section>
  );
}

export default ReferenceSolution;

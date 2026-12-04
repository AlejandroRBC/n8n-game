import { Info } from 'lucide-react';
import { cardsById } from '../../data/cards/index.ts';
import { n8nEquivalencesById } from '../../data/n8n-equivalences.ts';
import type { Card } from '../../types/card.ts';
import type { Challenge } from '../../types/challenge.ts';
import CategoryBadge from '../ui/CategoryBadge.tsx';
import CardIcon from '../ui/CardIcon.tsx';
import { TEXTOS } from '../ui/textos.ts';
import { TEXTOS_RESULTADOS } from './textosResultados.ts';

interface Props {
  desafio: Challenge;
}

function FilaCarta({ carta }: { carta: Card }) {
  const equivalencia = n8nEquivalencesById.get(carta.n8nEquivalence);
  return (
    <li className="flex flex-col gap-1 rounded-xl border border-slate-200 p-4">
      <div className="flex items-center gap-2">
        <CardIcon nombre={carta.icon} className="size-5" />
        <span className="font-semibold">{carta.name}</span>
        <CategoryBadge categoria={carta.category} />
      </div>
      <p className="text-sm">
        <span className="font-semibold">{TEXTOS.funcion}: </span>
        {carta.workflowRole}
      </p>
      {equivalencia !== undefined && (
        <>
          <p className="text-sm">
            <span className="font-semibold">{TEXTOS.nodoN8n}: </span>
            <code className="rounded bg-slate-100 px-1">{equivalencia.nodeName}</code> —{' '}
            {equivalencia.whatItDoes}
          </p>
          <p className="text-sm">
            <span className="font-semibold">{TEXTOS.porQue}: </span>
            {equivalencia.whyUsed}
          </p>
        </>
      )}
    </li>
  );
}

function Grupo({ titulo, cartas }: { titulo: string; cartas: Card[] }) {
  if (cartas.length === 0) return null;
  return (
    <div className="flex flex-col gap-2">
      <h3 className="font-semibold text-slate-600">{titulo}</h3>
      <ul className="grid grid-cols-2 gap-3">
        {cartas.map((carta) => (
          <FilaCarta key={carta.id} carta={carta} />
        ))}
      </ul>
    </div>
  );
}

/** Cartas de la solución de referencia, en el orden de los espacios. */
function cartasDeReferencia(desafio: Challenge): Card[] {
  return desafio.slots.flatMap((espacio) => {
    const cardId = desafio.referenceSolution[espacio.id];
    return cardId === undefined ? [] : (cardsById.get(cardId) ?? []);
  });
}

/**
 * Sección C: cada carta de la referencia con su función y su equivalencia en n8n,
 * el orden lógico del workflow y, aparte, las cartas que no hacían falta.
 */
function N8nExplanation({ desafio }: Props) {
  const deReferencia = cartasDeReferencia(desafio);
  const enSolucion = new Set(deReferencia.map((carta) => carta.id));
  const noNecesarias = desafio.availableCardIds
    .filter((id) => !enSolucion.has(id))
    .flatMap((id) => cardsById.get(id) ?? []);
  return (
    <section className="flex flex-col gap-4 rounded-2xl bg-white p-6 shadow-sm">
      <h2 className="text-xl font-semibold">{TEXTOS.explicacionN8n}</h2>
      <p className="flex items-center gap-2 rounded-lg bg-slate-100 p-3 text-sm text-slate-700">
        <Info className="size-5 shrink-0" aria-hidden />
        {TEXTOS.aclaracionCategorias}
      </p>
      <Grupo titulo={TEXTOS.cartasDeLaSolucion} cartas={deReferencia} />
      <div className="flex flex-col gap-1">
        <h3 className="font-semibold text-slate-600">{TEXTOS_RESULTADOS.ordenLogico}</h3>
        <p className="text-slate-700">{desafio.explanation}</p>
      </div>
      <Grupo titulo={TEXTOS.cartasNoNecesarias} cartas={noNecesarias} />
    </section>
  );
}

export default N8nExplanation;

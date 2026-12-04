import { cardsById } from '../../data/cards/index.ts';
import { n8nEquivalencesById } from '../../data/n8n-equivalences.ts';
import type { Card } from '../../types/card.ts';
import type { Challenge } from '../../types/challenge.ts';
import CategoryBadge from '../ui/CategoryBadge.tsx';
import CardIcon from '../ui/CardIcon.tsx';
import { TEXTOS } from '../ui/textos.ts';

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

/** Cada carta del desafío con su función y su nodo o concepto equivalente en n8n. */
function N8nExplanation({ desafio }: Props) {
  const enSolucion = new Set(Object.values(desafio.referenceSolution));
  const cartas = desafio.availableCardIds.flatMap((id) => cardsById.get(id) ?? []);
  return (
    <section className="flex flex-col gap-4 rounded-2xl bg-white p-6 shadow-sm">
      <h2 className="text-xl font-semibold">{TEXTOS.explicacionN8n}</h2>
      <Grupo
        titulo={TEXTOS.cartasDeLaSolucion}
        cartas={cartas.filter((carta) => enSolucion.has(carta.id))}
      />
      <Grupo
        titulo={TEXTOS.cartasNoNecesarias}
        cartas={cartas.filter((carta) => !enSolucion.has(carta.id))}
      />
      <p className="text-xs text-slate-500">{TEXTOS.aclaracionCategorias}</p>
    </section>
  );
}

export default N8nExplanation;

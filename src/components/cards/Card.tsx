import type { Card as CardModel } from '../../types/card.ts';
import CategoryBadge from '../ui/CategoryBadge.tsx';
import { CATEGORIAS } from '../ui/categorias.ts';
import CardIcon from '../ui/CardIcon.tsx';

interface Props {
  carta: CardModel;
  /** Atenúa la carta (p. ej. mientras su copia se arrastra). */
  atenuada?: boolean;
}

/** Vista de una carta. Sin lógica de arrastre. */
function Card({ carta, atenuada = false }: Props) {
  const { borde, fondoSuave, texto } = CATEGORIAS[carta.category];
  return (
    <article
      className={`${borde} flex w-44 flex-col gap-2 rounded-xl border-2 bg-white p-3 shadow-sm ${
        atenuada ? 'opacity-40' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className={`${fondoSuave} ${texto} rounded-lg p-1.5`}>
          <CardIcon nombre={carta.icon} className="size-6" />
        </span>
        <CategoryBadge categoria={carta.category} />
      </div>
      <h3 className="leading-tight font-semibold">{carta.name}</h3>
      <p className="text-xs leading-snug text-slate-600">{carta.description}</p>
    </article>
  );
}

export default Card;

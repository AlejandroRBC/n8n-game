import type { Category } from '../../types/card.ts';
import { CATEGORIAS } from './categorias.ts';

interface Props {
  categoria: Category;
}

/** Etiqueta de categoría: color, icono y texto (nunca solo color). */
function CategoryBadge({ categoria }: Props) {
  const { etiqueta, Icono, fondo } = CATEGORIAS[categoria];
  return (
    <span
      className={`${fondo} inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold text-white`}
    >
      <Icono className="size-3.5" aria-hidden />
      {etiqueta}
    </span>
  );
}

export default CategoryBadge;

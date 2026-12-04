import { CircleCheck, TriangleAlert } from 'lucide-react';
import type { Slot } from '../../types/board.ts';
import type { Card } from '../../types/card.ts';
import CardIcon from '../ui/CardIcon.tsx';
import CategoryBadge from '../ui/CategoryBadge.tsx';
import { CATEGORIAS } from '../ui/categorias.ts';
import { TEXTOS_RESULTADOS } from './textosResultados.ts';

/** `neutro`: sin marca (tablero de referencia o espacio vacío sin error). */
export type EstadoEspacio = 'correcto' | 'error' | 'neutro';

interface Props {
  espacio: Slot;
  nombre: string;
  carta: Card | undefined;
  estado: EstadoEspacio;
}

const CLASE_ESTADO: Record<EstadoEspacio, string> = {
  correcto: 'border-solid border-action',
  error: 'border-solid border-red-600 ring-2 ring-red-200',
  neutro: 'border-dashed',
};

function Marca({ estado }: { estado: EstadoEspacio }) {
  if (estado === 'neutro') return null;
  const esError = estado === 'error';
  const Icono = esError ? TriangleAlert : CircleCheck;
  return (
    <span
      className={`flex items-center gap-1 text-xs font-bold ${esError ? 'text-red-700' : 'text-action'}`}
    >
      <Icono className="size-4" aria-hidden />
      {esError ? TEXTOS_RESULTADOS.marcaError : TEXTOS_RESULTADOS.marcaCorrecto}
    </span>
  );
}

/** Espacio estático del tablero de resultados (sin arrastre). */
function ResultSlot({ espacio, nombre, carta, estado }: Props) {
  const { borde, fondoSuave } = CATEGORIAS[espacio.allowedCategory];
  return (
    <div
      className={`${borde} ${fondoSuave} ${CLASE_ESTADO[estado]} flex min-h-36 w-40 flex-col gap-2 rounded-xl border-2 p-2`}
    >
      <div className="flex items-start justify-between gap-1">
        <span className="text-xs font-semibold text-slate-700">{nombre}</span>
        <Marca estado={estado} />
      </div>
      <CategoryBadge categoria={espacio.allowedCategory} />
      {carta === undefined ? (
        <p className="flex flex-1 items-center justify-center text-sm text-slate-500">
          {TEXTOS_RESULTADOS.espacioVacio}
        </p>
      ) : (
        <div className="flex flex-1 items-center gap-2 rounded-lg bg-white p-2 shadow-sm">
          <CardIcon nombre={carta.icon} className="size-5 shrink-0" />
          <span className="text-sm leading-tight font-semibold">{carta.name}</span>
        </div>
      )}
    </div>
  );
}

export default ResultSlot;

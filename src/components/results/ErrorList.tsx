import { TriangleAlert } from 'lucide-react';
import type { ExplainedError } from '../../engine/errors.ts';
import { TEXTOS } from '../ui/textos.ts';

interface Props {
  errores: readonly ExplainedError[];
  sinCartas: boolean;
}

/** Errores explicados generados por el motor. Nunca un "incorrecto" genérico. */
function ErrorList({ errores, sinCartas }: Props) {
  return (
    <section className="flex flex-col gap-3 rounded-2xl bg-white p-6 shadow-sm">
      <h2 className="text-xl font-semibold">{TEXTOS.errores}</h2>
      {sinCartas && <p className="text-lg font-semibold text-red-600">{TEXTOS.sinCartas}</p>}
      {errores.length === 0 ? (
        <p className="text-slate-600">{TEXTOS.sinErrores}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {errores.map((error, indice) => (
            <li
              key={`${error.kind}-${error.requirementId ?? error.slotId ?? indice}`}
              className="flex gap-2 rounded-lg bg-red-50 p-3 text-red-900"
            >
              <TriangleAlert className="mt-0.5 size-5 shrink-0" aria-hidden />
              {error.message}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default ErrorList;

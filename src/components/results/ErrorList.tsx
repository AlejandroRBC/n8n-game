import { TriangleAlert } from 'lucide-react';
import type { ExplainedError } from '../../engine/errors.ts';
import type { EvaluationResult } from '../../engine/evaluationTypes.ts';
import type { Challenge } from '../../types/challenge.ts';
import { TEXTOS } from '../ui/textos.ts';
import { espaciosDelError, nombreDelEspacio } from './erroresPorEspacio.ts';
import { TEXTOS_RESULTADOS } from './textosResultados.ts';

interface Props {
  errores: readonly ExplainedError[];
  desafio: Challenge;
  evaluacion: EvaluationResult;
  sinCartas: boolean;
}

/** Errores explicados del motor, con el espacio al que se refieren cuando aplica. */
function ErrorList({ errores, desafio, evaluacion, sinCartas }: Props) {
  return (
    <section className="flex flex-col gap-3 rounded-2xl bg-white p-6 shadow-sm">
      <h2 className="text-xl font-semibold">{TEXTOS.errores}</h2>
      {sinCartas && <p className="text-lg font-semibold text-red-600">{TEXTOS.sinCartas}</p>}
      {errores.length === 0 ? (
        <p className="text-slate-600">{TEXTOS.sinErrores}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {errores.map((error, indice) => {
            const espacios = espaciosDelError(error, desafio, evaluacion);
            return (
              <li
                key={`${error.kind}-${error.requirementId ?? error.slotId ?? indice}`}
                className="flex gap-2 rounded-lg bg-red-50 p-3 text-red-900"
              >
                <TriangleAlert className="mt-0.5 size-5 shrink-0" aria-hidden />
                <div>
                  {espacios.length > 0 && (
                    <span className="block text-sm font-semibold">
                      {TEXTOS_RESULTADOS.espacio}:{' '}
                      {espacios.map((id) => nombreDelEspacio(desafio, id)).join(', ')}
                    </span>
                  )}
                  {error.message}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export default ErrorList;

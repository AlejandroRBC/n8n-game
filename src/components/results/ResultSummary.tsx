import { CircleCheck, CircleX } from 'lucide-react';
import type { Difficulty } from '../../types/challenge.ts';
import { formatearPuntos, formatearSegundos } from '../ui/formato.ts';
import { ETIQUETAS_DIFICULTAD, TEXTOS } from '../ui/textos.ts';
import { TEXTOS_RESULTADOS } from './textosResultados.ts';

interface Props {
  puntos: number;
  tiempoMs: number;
  dificultad: Difficulty;
  esCorrecto: boolean;
  requisitosCumplidos: number;
  requisitosTotales: number;
}

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <div className="flex flex-col items-center rounded-xl bg-slate-100 px-6 py-3">
      <span className="text-sm text-slate-500">{etiqueta}</span>
      <span className="text-3xl font-bold">{valor}</span>
    </div>
  );
}

/** Sección A: puntuación, tiempo, dificultad, evaluación y requisitos acertados. */
function ResultSummary(props: Props) {
  const { puntos, tiempoMs, dificultad, esCorrecto, requisitosCumplidos, requisitosTotales } =
    props;
  const Icono = esCorrecto ? CircleCheck : CircleX;
  return (
    <section className="flex flex-col items-center gap-4 rounded-2xl bg-white p-6 shadow-sm">
      <p
        className={`flex items-center gap-2 text-2xl font-bold ${esCorrecto ? 'text-action' : 'text-red-600'}`}
      >
        <Icono className="size-8" aria-hidden />
        {esCorrecto ? TEXTOS.workflowCorrecto : TEXTOS.workflowIncorrecto}
      </p>
      <div className="flex flex-wrap justify-center gap-4">
        <Dato etiqueta={TEXTOS.puntuacion} valor={formatearPuntos(puntos)} />
        <Dato etiqueta={TEXTOS.tiempo} valor={formatearSegundos(tiempoMs)} />
        <Dato etiqueta={TEXTOS.dificultad} valor={ETIQUETAS_DIFICULTAD[dificultad]} />
        <Dato
          etiqueta={TEXTOS_RESULTADOS.evaluacion}
          valor={esCorrecto ? TEXTOS_RESULTADOS.correcto : TEXTOS_RESULTADOS.incorrecto}
        />
      </div>
      <p className="text-lg text-slate-700">
        {TEXTOS_RESULTADOS.requisitosAcertados(requisitosCumplidos, requisitosTotales)}
      </p>
    </section>
  );
}

export default ResultSummary;

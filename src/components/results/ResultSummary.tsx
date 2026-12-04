import { CircleCheck, CircleX } from 'lucide-react';
import type { Difficulty } from '../../types/challenge.ts';
import { formatearPuntos, formatearSegundos } from '../ui/formato.ts';
import { ETIQUETAS_DIFICULTAD, TEXTOS } from '../ui/textos.ts';

interface Props {
  puntos: number;
  tiempoMs: number;
  dificultad: Difficulty;
  esCorrecto: boolean;
}

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <div className="flex flex-col items-center rounded-xl bg-slate-100 px-6 py-3">
      <span className="text-sm text-slate-500">{etiqueta}</span>
      <span className="text-3xl font-bold">{valor}</span>
    </div>
  );
}

/** Puntuación total, tiempo usado y dificultad, redondeados a un decimal. */
function ResultSummary({ puntos, tiempoMs, dificultad, esCorrecto }: Props) {
  const Icono = esCorrecto ? CircleCheck : CircleX;
  return (
    <section className="flex flex-col items-center gap-4 rounded-2xl bg-white p-6 shadow-sm">
      <p
        className={`flex items-center gap-2 text-2xl font-bold ${esCorrecto ? 'text-action' : 'text-red-600'}`}
      >
        <Icono className="size-8" aria-hidden />
        {esCorrecto ? TEXTOS.workflowCorrecto : TEXTOS.workflowIncorrecto}
      </p>
      <div className="flex gap-4">
        <Dato etiqueta={TEXTOS.puntuacion} valor={formatearPuntos(puntos)} />
        <Dato etiqueta={TEXTOS.tiempo} valor={formatearSegundos(tiempoMs)} />
        <Dato etiqueta={TEXTOS.dificultad} valor={ETIQUETAS_DIFICULTAD[dificultad]} />
      </div>
    </section>
  );
}

export default ResultSummary;

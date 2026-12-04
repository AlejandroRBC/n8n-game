import { RotateCcw } from 'lucide-react';
import { agruparErrores } from '../components/results/erroresPorEspacio.ts';
import ErrorList from '../components/results/ErrorList.tsx';
import N8nExplanation from '../components/results/N8nExplanation.tsx';
import { resumirPuntuacion } from '../components/results/resumenPuntuacion.ts';
import ResultSummary from '../components/results/ResultSummary.tsx';
import ScoreBreakdown from '../components/results/ScoreBreakdown.tsx';
import WorkflowComparison from '../components/results/WorkflowComparison.tsx';
import { TEXTOS } from '../components/ui/textos.ts';
import { challengeOf, useGameStore } from '../store/gameStore.ts';
import { selectResult } from '../store/selectors.ts';

/** Resultados (documento, sección 9): A. resultado, B. comparación, C. explicación n8n. */
function ResultsScreen() {
  const desafio = useGameStore(challengeOf);
  const resultado = useGameStore(selectResult);
  const colocaciones = useGameStore((s) => s.placements);
  const reset = useGameStore((s) => s.reset);

  if (desafio === undefined || resultado === null) return null;

  const { evaluation, score, errors, elapsedMs } = resultado;
  const resumen = resumirPuntuacion(score, evaluation);
  const erroresDelTablero = agruparErrores(errors, desafio, evaluation);

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 p-6">
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">
          {TEXTOS.resultados}: {desafio.title}
        </h1>
        <button
          type="button"
          onClick={reset}
          className="flex shrink-0 items-center gap-2 rounded-lg bg-slate-900 px-6 py-3 text-lg font-semibold text-white hover:bg-slate-700"
        >
          <RotateCcw className="size-5" aria-hidden />
          {TEXTOS.nuevaPartida}
        </button>
      </header>
      <ResultSummary
        puntos={score.total}
        tiempoMs={elapsedMs}
        dificultad={desafio.difficulty}
        esCorrecto={evaluation.isCorrect}
        requisitosCumplidos={resumen.requisitosCumplidos}
        requisitosTotales={resumen.requisitosTotales}
      />
      <ScoreBreakdown resumen={resumen} />
      <ErrorList
        errores={errors}
        desafio={desafio}
        evaluacion={evaluation}
        sinCartas={Object.keys(colocaciones).length === 0}
      />
      <WorkflowComparison
        desafio={desafio}
        colocaciones={colocaciones}
        errores={erroresDelTablero}
      />
      <N8nExplanation desafio={desafio} />
    </div>
  );
}

export default ResultsScreen;

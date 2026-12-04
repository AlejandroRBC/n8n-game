import { RotateCcw } from 'lucide-react';
import ErrorList from '../components/results/ErrorList.tsx';
import N8nExplanation from '../components/results/N8nExplanation.tsx';
import ReferenceSolution from '../components/results/ReferenceSolution.tsx';
import ResultSummary from '../components/results/ResultSummary.tsx';
import { TEXTOS } from '../components/ui/textos.ts';
import { challengeOf, useGameStore } from '../store/gameStore.ts';
import { selectResult } from '../store/selectors.ts';

/** Resultado de la única validación, solución de referencia y explicación n8n. */
function ResultsScreen() {
  const desafio = useGameStore(challengeOf);
  const resultado = useGameStore(selectResult);
  const sinCartas = useGameStore((s) => Object.keys(s.placements).length === 0);
  const reset = useGameStore((s) => s.reset);

  if (desafio === undefined || resultado === null) return null;

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 p-6">
      <header className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">
          {TEXTOS.resultados}: {desafio.title}
        </h1>
        <button
          type="button"
          onClick={reset}
          className="flex items-center gap-2 rounded-lg bg-slate-900 px-6 py-3 text-lg font-semibold text-white hover:bg-slate-700"
        >
          <RotateCcw className="size-5" aria-hidden />
          {TEXTOS.nuevaPartida}
        </button>
      </header>
      <ResultSummary
        puntos={resultado.score.total}
        tiempoMs={resultado.elapsedMs}
        dificultad={desafio.difficulty}
        esCorrecto={resultado.evaluation.isCorrect}
      />
      <ErrorList errores={resultado.errors} sinCartas={sinCartas} />
      <ReferenceSolution desafio={desafio} />
      <N8nExplanation desafio={desafio} />
    </div>
  );
}

export default ResultsScreen;

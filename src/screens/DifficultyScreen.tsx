import { CATEGORIAS } from '../components/ui/categorias.ts';
import CategoryBadge from '../components/ui/CategoryBadge.tsx';
import { DIFICULTADES, ETIQUETAS_DIFICULTAD, TEXTOS } from '../components/ui/textos.ts';
import { challengesByDifficulty } from '../data/challenges/index.ts';
import { useGameStore } from '../store/gameStore.ts';
import type { Category } from '../types/card.ts';
import type { Difficulty } from '../types/challenge.ts';

const CATEGORIAS_VISIBLES = Object.keys(CATEGORIAS) as Category[];

/**
 * Primer desafío de la dificultad.
 * TODO(decisión pendiente): cómo elegir entre varios desafíos de una misma dificultad
 * (orden fijo o al azar); depende del catálogo definitivo (documento, sección 15, punto 1).
 */
function primerDesafio(dificultad: Difficulty): string | undefined {
  return challengesByDifficulty(dificultad)[0]?.id;
}

/** Pantalla inicial: selección de dificultad (RF-01). */
function DifficultyScreen() {
  const selectDifficulty = useGameStore((s) => s.selectDifficulty);
  const startChallenge = useGameStore((s) => s.startChallenge);

  return (
    <section className="flex min-h-full flex-col items-center justify-center gap-8 p-8">
      <div className="flex flex-col items-center gap-3">
        <h1 className="text-6xl font-bold">{TEXTOS.titulo}</h1>
        <p className="text-xl text-slate-600">{TEXTOS.lema}</p>
      </div>
      <ul className="flex gap-2">
        {CATEGORIAS_VISIBLES.map((categoria) => (
          <li key={categoria}>
            <CategoryBadge categoria={categoria} />
          </li>
        ))}
      </ul>
      <h2 className="text-2xl font-semibold">{TEXTOS.elegirDificultad}</h2>
      <div className="flex gap-4">
        {DIFICULTADES.map((dificultad) => {
          const desafioId = primerDesafio(dificultad);
          return (
            <button
              key={dificultad}
              type="button"
              disabled={desafioId === undefined}
              onClick={() => {
                if (desafioId === undefined || !selectDifficulty(dificultad).ok) return;
                startChallenge(desafioId, Date.now());
              }}
              className="flex w-48 flex-col items-center justify-center gap-1 rounded-2xl bg-slate-900 px-6 py-5 text-2xl font-semibold text-white shadow hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
            >
              {ETIQUETAS_DIFICULTAD[dificultad]}
              {desafioId === undefined && (
                <span className="text-sm font-normal">{TEXTOS.proximamente}</span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}

export default DifficultyScreen;

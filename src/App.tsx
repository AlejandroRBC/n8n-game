import ChallengeScreen from './screens/ChallengeScreen.tsx';
import DifficultyScreen from './screens/DifficultyScreen.tsx';
import ResultsScreen from './screens/ResultsScreen.tsx';
import { useGameStore } from './store/gameStore.ts';

/** Navegación según el estado de la partida: idle → desafío → resultados. */
function App() {
  const estado = useGameStore((s) => s.status);
  // La clave por partida desmonta las pantallas al empezar otra: no queda estado local previo.
  const partida = useGameStore((s) => s.startedAt);

  return (
    <main className="min-h-full bg-slate-50 font-sans text-slate-900">
      {estado === 'idle' && <DifficultyScreen />}
      {estado === 'playing' && <ChallengeScreen key={partida} />}
      {estado === 'validated' && <ResultsScreen key={partida} />}
    </main>
  );
}

export default App;

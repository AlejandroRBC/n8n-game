import DifficultyScreen from './screens/DifficultyScreen.tsx';

// La navegación entre pantallas según el store se añade en el paso 4.
function App() {
  return (
    <main className="min-h-full bg-slate-50 font-sans text-slate-900">
      <DifficultyScreen />
    </main>
  );
}

export default App;

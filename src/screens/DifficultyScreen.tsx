// Pantalla mínima del andamiaje. La selección real de dificultad (RF-01) llega en el paso 5.
const TEXTOS = {
  titulo: 'THE n8n GAME',
  lema: 'Construye. Conecta. Automatiza.',
} as const;

const CATEGORIAS_DEMO = [
  { etiqueta: 'Triggers', clase: 'bg-trigger' },
  { etiqueta: 'Acciones', clase: 'bg-action' },
  { etiqueta: 'Condiciones', clase: 'bg-condition' },
  { etiqueta: 'Procesamiento', clase: 'bg-processing' },
  { etiqueta: 'Resultados', clase: 'bg-result' },
] as const;

function DifficultyScreen() {
  return (
    <section className="flex min-h-full flex-col items-center justify-center gap-6 p-8">
      <h1 className="text-5xl font-bold">{TEXTOS.titulo}</h1>
      <p className="text-xl text-slate-600">{TEXTOS.lema}</p>
      <ul className="flex gap-3">
        {CATEGORIAS_DEMO.map(({ etiqueta, clase }) => (
          <li key={etiqueta} className={`${clase} rounded-md px-3 py-1 text-sm text-white`}>
            {etiqueta}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default DifficultyScreen;

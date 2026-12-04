import type { Placements } from '../../types/board.ts';
import type { Challenge } from '../../types/challenge.ts';
import type { ErroresDelTablero } from './erroresPorEspacio.ts';
import ExtraCards from './ExtraCards.tsx';
import ResultBoard from './ResultBoard.tsx';
import type { EstadoEspacio } from './ResultSlot.tsx';
import { TEXTOS } from '../ui/textos.ts';
import { TEXTOS_RESULTADOS } from './textosResultados.ts';

interface Props {
  desafio: Challenge;
  colocaciones: Placements;
  errores: ErroresDelTablero;
}

/**
 * Sección B: tablero del jugador junto al de referencia. En pantallas estrechas
 * se apilan (una columna) en lugar de reducirse.
 */
function WorkflowComparison({ desafio, colocaciones, errores }: Props) {
  const estadoJugador = (slotId: string): EstadoEspacio => {
    if (errores.porEspacio.has(slotId)) return 'error';
    return colocaciones[slotId] === undefined ? 'neutro' : 'correcto';
  };

  return (
    <section className="flex flex-col gap-4 rounded-2xl bg-white p-6 shadow-sm">
      <h2 className="text-xl font-semibold">{TEXTOS_RESULTADOS.comparacion}</h2>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <ResultBoard
          titulo={TEXTOS_RESULTADOS.tuWorkflow}
          desafio={desafio}
          colocaciones={colocaciones}
          estadoDe={estadoJugador}
        />
        <ResultBoard
          titulo={TEXTOS.solucionReferencia}
          desafio={desafio}
          colocaciones={desafio.referenceSolution}
          estadoDe={() => 'neutro'}
        />
      </div>
      <ExtraCards sobrantes={errores.sobrantes} desafio={desafio} />
    </section>
  );
}

export default WorkflowComparison;

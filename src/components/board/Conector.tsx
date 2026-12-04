import { ArrowRight, CornerDownRight } from 'lucide-react';
import { ETIQUETAS_RAMA, TEXTOS } from '../ui/textos.ts';
import type { Conexion } from './conexiones.ts';

interface Props {
  conexion: Conexion;
  /** Clases de tamaño del icono de la flecha. */
  tamanoIcono: string;
}

/** Flecha entre dos espacios; en las salidas de una condición, con su etiqueta "Sí" / "No". */
function Conector({ conexion, tamanoIcono }: Props) {
  const Icono = conexion.forma === 'derecha' ? ArrowRight : CornerDownRight;
  const etiqueta = conexion.etiqueta === undefined ? undefined : ETIQUETAS_RAMA[conexion.etiqueta];
  return (
    <div
      className="flex flex-col items-center justify-center gap-1 text-slate-400"
      style={{ gridRow: conexion.fila, gridColumn: conexion.columna }}
      aria-label={etiqueta === undefined ? undefined : TEXTOS.salida(etiqueta)}
    >
      {etiqueta !== undefined && (
        <span className="rounded bg-slate-700 px-2 py-0.5 text-sm font-bold text-white">
          {etiqueta}
        </span>
      )}
      <Icono className={tamanoIcono} aria-hidden />
    </div>
  );
}

export default Conector;

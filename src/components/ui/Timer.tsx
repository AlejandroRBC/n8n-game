import { Timer as IconoTimer } from 'lucide-react';
import { useTiempoTranscurrido } from '../../hooks/useTiempoTranscurrido.ts';
import { formatearReloj } from './formato.ts';
import { TEXTOS } from './textos.ts';

interface Props {
  inicio: number | null;
}

/** Cronómetro en vivo. Solo muestra; no guarda el tiempo. */
function Timer({ inicio }: Props) {
  const transcurrido = useTiempoTranscurrido(inicio);
  return (
    <div
      className="flex items-center gap-2 rounded-lg bg-white px-4 py-2 font-mono text-2xl shadow-sm"
      aria-label={TEXTOS.tiempo}
    >
      <IconoTimer className="size-6 text-slate-500" aria-hidden />
      {formatearReloj(transcurrido)}
    </div>
  );
}

export default Timer;

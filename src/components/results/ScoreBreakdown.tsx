import { formatearPuntos } from '../ui/formato.ts';
import type { ResumenPuntuacion } from './resumenPuntuacion.ts';
import { ETIQUETAS_CRITERIO, TEXTOS_RESULTADOS } from './textosResultados.ts';

interface Props {
  resumen: ResumenPuntuacion;
}

/** Desglose por criterio. La penalización ya está restada de "acciones" y se indica debajo. */
function ScoreBreakdown({ resumen }: Props) {
  return (
    <section className="flex flex-col gap-3 rounded-2xl bg-white p-6 shadow-sm">
      <h2 className="text-xl font-semibold">{TEXTOS_RESULTADOS.desglose}</h2>
      <table className="w-full max-w-xl">
        <tbody>
          {resumen.filas.map(({ criterio, puntos, maximo }) => (
            <tr key={criterio} className="border-b border-slate-100 align-top">
              <th scope="row" className="py-2 text-left font-normal">
                {ETIQUETAS_CRITERIO[criterio]}
                {criterio === 'actions' && resumen.penalizacion !== null && (
                  <span className="block text-sm text-red-700">
                    {TEXTOS_RESULTADOS.penalizacion(resumen.penalizacion.cartas)}: −
                    {formatearPuntos(resumen.penalizacion.puntos)}
                  </span>
                )}
              </th>
              <td className="py-2 text-right font-mono">
                {formatearPuntos(puntos)} / {formatearPuntos(maximo)}
              </td>
            </tr>
          ))}
          <tr className="font-bold">
            <th scope="row" className="py-2 text-left">
              {TEXTOS_RESULTADOS.total}
            </th>
            <td className="py-2 text-right font-mono">
              {formatearPuntos(resumen.total)} / {formatearPuntos(resumen.maximo)}
            </td>
          </tr>
        </tbody>
      </table>
    </section>
  );
}

export default ScoreBreakdown;

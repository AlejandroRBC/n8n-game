import { Flag, GitBranch, Play, Shuffle, Zap, type LucideIcon } from 'lucide-react';
import type { Category } from '../../types/card.ts';

/**
 * Presentación de cada categoría: etiqueta, icono y clases de Tailwind.
 * Los colores se definen una sola vez como tokens en `src/styles/index.css`;
 * aquí solo se referencian. Las clases van completas para que Tailwind las detecte.
 */
export interface EstiloCategoria {
  etiqueta: string;
  Icono: LucideIcon;
  fondo: string;
  fondoSuave: string;
  borde: string;
  texto: string;
}

export const CATEGORIAS: Record<Category, EstiloCategoria> = {
  trigger: {
    etiqueta: 'Trigger',
    Icono: Zap,
    fondo: 'bg-trigger',
    fondoSuave: 'bg-trigger-soft',
    borde: 'border-trigger',
    texto: 'text-trigger',
  },
  action: {
    etiqueta: 'Acción',
    Icono: Play,
    fondo: 'bg-action',
    fondoSuave: 'bg-action-soft',
    borde: 'border-action',
    texto: 'text-action',
  },
  condition: {
    etiqueta: 'Condición',
    Icono: GitBranch,
    fondo: 'bg-condition',
    fondoSuave: 'bg-condition-soft',
    borde: 'border-condition',
    texto: 'text-condition',
  },
  processing: {
    etiqueta: 'Procesamiento',
    Icono: Shuffle,
    fondo: 'bg-processing',
    fondoSuave: 'bg-processing-soft',
    borde: 'border-processing',
    texto: 'text-processing',
  },
  result: {
    etiqueta: 'Resultado',
    Icono: Flag,
    fondo: 'bg-result',
    fondoSuave: 'bg-result-soft',
    borde: 'border-result',
    texto: 'text-result',
  },
};

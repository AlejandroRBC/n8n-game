import type { Card } from '../../types/card.ts';

export const processingCards: Card[] = [
  {
    id: 'processing-filter-records',
    name: 'Filtrar registros',
    icon: 'Funnel',
    category: 'processing',
    description: 'Deja pasar solo los registros de una lista que cumplen un criterio.',
    workflowRole: 'Reduce un conjunto de datos a los elementos que interesan.',
    n8nEquivalence: 'n8n-filter',
  },
];

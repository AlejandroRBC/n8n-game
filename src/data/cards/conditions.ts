import type { Card } from '../../types/card.ts';

export const conditionCards: Card[] = [
  {
    id: 'condition-verify-info',
    name: 'Verificar información',
    icon: 'SearchCheck',
    category: 'condition',
    description: 'Revisa que los datos recibidos cumplan lo que se espera de ellos.',
    workflowRole: 'Decide si el workflow puede seguir con los datos que tiene.',
    n8nEquivalence: 'n8n-if-verify',
  },
  {
    id: 'condition-request-complete',
    name: 'Comprobar si una solicitud está completa',
    icon: 'ListChecks',
    category: 'condition',
    description: 'Comprueba que la solicitud tenga todos sus campos llenos.',
    workflowRole: 'Deja pasar solo las solicitudes completas.',
    n8nEquivalence: 'n8n-if-complete',
  },
];

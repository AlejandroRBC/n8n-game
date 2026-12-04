import type { Card } from '../../types/card.ts';

export const actionCards: Card[] = [
  {
    id: 'action-save-info',
    name: 'Guardar información',
    icon: 'Database',
    category: 'action',
    description: 'Almacena los datos recibidos en una hoja de cálculo o base de datos.',
    workflowRole: 'Conserva los datos del proceso para consultarlos después.',
    n8nEquivalence: 'n8n-spreadsheet-node',
  },
  {
    id: 'action-send-email',
    name: 'Enviar correo',
    icon: 'Send',
    category: 'action',
    description: 'Envía un correo electrónico a una persona.',
    workflowRole: 'Comunica un resultado o una confirmación por correo.',
    n8nEquivalence: 'n8n-send-email',
  },
  {
    id: 'action-query-api',
    name: 'Consultar una API',
    icon: 'Globe',
    category: 'action',
    description: 'Pide datos a un servicio externo mediante una petición web.',
    workflowRole: 'Obtiene información de otro sistema para usarla en el workflow.',
    n8nEquivalence: 'n8n-http-request',
  },
];

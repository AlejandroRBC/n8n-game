import type { Card } from '../../types/card.ts';

export const triggerCards: Card[] = [
  {
    id: 'trigger-form-received',
    name: 'Formulario recibido',
    icon: 'ClipboardList',
    category: 'trigger',
    description: 'Se activa cuando alguien envía un formulario.',
    workflowRole: 'Inicia la automatización cada vez que se recibe un formulario.',
    n8nEquivalence: 'n8n-form-trigger',
  },
  {
    id: 'trigger-email-received',
    name: 'Correo recibido',
    icon: 'MailOpen',
    category: 'trigger',
    description: 'Se activa cuando llega un correo nuevo a una bandeja.',
    workflowRole: 'Inicia la automatización cuando entra un correo electrónico.',
    n8nEquivalence: 'n8n-email-trigger',
  },
];

import type { Card } from '../../types/card.ts';

export const resultCards: Card[] = [
  {
    id: 'result-record-completed',
    name: 'Registro completado',
    icon: 'ClipboardCheck',
    category: 'result',
    description: 'La solicitud quedó guardada y el proceso terminó bien.',
    workflowRole: 'Marca el final del camino en el que todo salió como se esperaba.',
    n8nEquivalence: 'n8n-fin-registro',
  },
  {
    id: 'result-email-sent',
    name: 'Correo enviado',
    icon: 'MailCheck',
    category: 'result',
    description: 'La persona recibió el correo que le correspondía.',
    workflowRole: 'Marca el final de un camino que termina comunicando algo por correo.',
    n8nEquivalence: 'n8n-fin-correo',
  },
  {
    id: 'result-request-rejected',
    name: 'Solicitud rechazada',
    icon: 'CircleX',
    category: 'result',
    description: 'La solicitud no cumplió lo necesario y no siguió adelante.',
    workflowRole: 'Marca el final del camino de las solicitudes que no pasan la comprobación.',
    n8nEquivalence: 'n8n-fin-rechazo',
  },
];

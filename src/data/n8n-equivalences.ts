import type { N8nEquivalence } from '../types/card.ts';

export const n8nEquivalences: N8nEquivalence[] = [
  {
    id: 'n8n-form-trigger',
    nodeName: 'n8n Form Trigger',
    whatItDoes:
      'Publica un formulario web y arranca el workflow cada vez que alguien lo envía, entregando las respuestas como datos.',
    whyUsed:
      'Permite iniciar un proceso a partir de datos que escribe una persona, sin programar nada.',
  },
  {
    id: 'n8n-email-trigger',
    nodeName: 'Email Trigger (IMAP)',
    whatItDoes:
      'Revisa una bandeja de correo y arranca el workflow cuando llega un mensaje nuevo, con su remitente, asunto y contenido.',
    whyUsed: 'Sirve para automatizar procesos que empiezan con un correo entrante.',
  },
  {
    id: 'n8n-spreadsheet-node',
    nodeName: 'Google Sheets (o Postgres, Airtable…)',
    whatItDoes:
      'Agrega, lee o actualiza filas en una hoja de cálculo o base de datos con los datos del workflow.',
    whyUsed: 'Deja un registro permanente de lo ocurrido para consultarlo o procesarlo después.',
  },
  {
    id: 'n8n-send-email',
    nodeName: 'Send Email',
    whatItDoes: 'Envía un correo electrónico con destinatario, asunto y cuerpo configurables.',
    whyUsed: 'Notifica o confirma a una persona que su solicitud fue atendida.',
  },
  {
    id: 'n8n-http-request',
    nodeName: 'HTTP Request',
    whatItDoes: 'Hace una petición a cualquier API web y devuelve su respuesta como datos.',
    whyUsed: 'Conecta el workflow con servicios externos que no tienen un nodo propio.',
  },
  {
    id: 'n8n-if-verify',
    nodeName: 'If',
    whatItDoes:
      'Compara campos de los datos con valores esperados y envía cada elemento por la salida "true" o "false".',
    whyUsed:
      'Evita que el workflow siga con datos incorrectos: solo continúa lo que pasa la verificación.',
  },
  {
    id: 'n8n-if-complete',
    nodeName: 'If (con la regla "is not empty")',
    whatItDoes:
      'Revisa que los campos obligatorios no estén vacíos y separa las solicitudes completas de las incompletas.',
    whyUsed: 'Impide guardar registros a medias, que después obligan a pedir los datos otra vez.',
  },
  {
    id: 'n8n-filter',
    nodeName: 'Filter',
    whatItDoes:
      'Recorre una lista de elementos y conserva solo los que cumplen las condiciones; el resto se descarta.',
    whyUsed:
      'Sirve para quedarse con una parte de muchos registros, no para decidir qué hacer con una sola solicitud.',
  },
  {
    id: 'n8n-fin-registro',
    nodeName: 'Fin de la rama (No Operation, do nothing)',
    whatItDoes:
      'No transforma los datos: marca en el lienzo dónde termina un camino, cuando el registro ya se guardó.',
    whyUsed: 'En un workflow con ramas, deja claro qué resultado produce cada camino al terminar.',
  },
  {
    id: 'n8n-fin-correo',
    nodeName: 'Salida del nodo Send Email',
    whatItDoes:
      'Cuando el envío termina, el nodo entrega los datos del mensaje enviado (destinatario, identificador).',
    whyUsed:
      'Confirma que la comunicación ocurrió y permite dejar constancia del envío o seguir con otro paso.',
  },
  {
    id: 'n8n-fin-rechazo',
    nodeName: 'Salida "false" del nodo If',
    whatItDoes:
      'Los elementos que no cumplen la condición salen por la salida "false" y siguen su propio camino.',
    whyUsed:
      'Permite tratar los casos rechazados aparte, sin mezclarlos con los aprobados ni guardarlos por error.',
  },
];

export const n8nEquivalencesById: ReadonlyMap<string, N8nEquivalence> = new Map(
  n8nEquivalences.map((equivalence) => [equivalence.id, equivalence]),
);

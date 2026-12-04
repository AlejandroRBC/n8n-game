import type { Challenge } from '../../../types/challenge.ts';

// Fuente de verdad: docs/desafios/solicitud-certificado.md (propuesta B).
// TODO(decisión pendiente): 4 espacios por desafío intermedio es un valor provisional
// (documento, sección 15, punto 6: cantidad de espacios por desafío).
export const solicitudCertificado: Challenge = {
  id: 'medium-solicitud-certificado',
  difficulty: 'medium',
  title: 'Solicitud de certificado',
  situation:
    'Un estudiante pide un certificado llenando un formulario. El sistema debe comprobar que la solicitud esté completa, guardarla y enviarle un correo de confirmación.',
  objective: 'Construye el workflow que procesa la solicitud en el orden correcto.',
  requirements: [
    'Iniciar con un formulario recibido.',
    'Comprobar que la solicitud esté completa antes de guardarla.',
    'Guardar la solicitud.',
    'Enviar un correo de confirmación.',
  ],
  slots: [
    {
      id: 'slot-trigger',
      label: 'Inicio del workflow',
      allowedCategory: 'trigger',
      required: true,
      position: { row: 0, col: 0 },
      connectsTo: ['slot-check'],
    },
    {
      id: 'slot-check',
      label: 'Comprobación',
      allowedCategory: 'condition',
      required: true,
      position: { row: 0, col: 1 },
      connectsTo: ['slot-save'],
    },
    {
      id: 'slot-save',
      label: 'Primera acción',
      allowedCategory: 'action',
      required: true,
      position: { row: 0, col: 2 },
      connectsTo: ['slot-email'],
    },
    {
      id: 'slot-email',
      label: 'Segunda acción',
      allowedCategory: 'action',
      required: true,
      position: { row: 0, col: 3 },
      connectsTo: [],
    },
  ],
  availableCardIds: [
    'trigger-form-received',
    'condition-verify-info',
    'condition-request-complete',
    'processing-filter-records',
    'action-save-info',
    'action-send-email',
    'action-query-api',
  ],
  distractorCardIds: ['processing-filter-records', 'action-query-api'],
  evaluation: {
    requirements: [
      {
        id: 'req-trigger-form',
        kind: 'trigger',
        description: 'El trigger debe ser de tipo formulario.',
        acceptedCardIds: ['trigger-form-received'],
        failureMessage:
          'El workflow debe iniciar con un formulario recibido: las solicitudes de certificado llegan por formulario.',
      },
      {
        id: 'req-condition-check',
        kind: 'condition',
        description: 'Debe haber una condición que compruebe la solicitud.',
        acceptedCardIds: ['condition-verify-info', 'condition-request-complete'],
        failureMessage:
          'Falta comprobar la solicitud antes de guardarla: el workflow debe verificar que esté completa.',
      },
      {
        id: 'req-save-info',
        kind: 'action',
        description: 'Debe haber una acción que guarde la solicitud.',
        acceptedCardIds: ['action-save-info'],
        failureMessage: 'Falta guardar la solicitud en un registro.',
      },
      {
        id: 'req-send-email',
        kind: 'action',
        description: 'Debe haber una acción que envíe un correo.',
        acceptedCardIds: ['action-send-email'],
        failureMessage: 'Falta enviar el correo de confirmación al estudiante.',
      },
      {
        id: 'req-order-form-before-check',
        kind: 'order',
        description: 'El formulario recibido debe ir antes de la comprobación.',
        beforeCardIds: ['trigger-form-received'],
        afterCardIds: ['condition-verify-info', 'condition-request-complete'],
        failureMessage: 'La comprobación debe ocurrir después de recibir el formulario.',
      },
      {
        id: 'req-order-check-before-save',
        kind: 'order',
        description: 'La comprobación debe ir antes de guardar la información.',
        beforeCardIds: ['condition-verify-info', 'condition-request-complete'],
        afterCardIds: ['action-save-info'],
        failureMessage: 'La solicitud debe comprobarse antes de guardarla.',
      },
      {
        id: 'req-order-save-before-email',
        kind: 'order',
        description: 'Guardar la información debe ir antes de enviar el correo.',
        beforeCardIds: ['action-save-info'],
        afterCardIds: ['action-send-email'],
        failureMessage: 'El correo de confirmación debe enviarse después de guardar la solicitud.',
      },
    ],
  },
  referenceSolution: {
    'slot-trigger': 'trigger-form-received',
    'slot-check': 'condition-request-complete',
    'slot-save': 'action-save-info',
    'slot-email': 'action-send-email',
  },
  explanation:
    'La solicitud entra por un formulario. Antes de guardarla se comprueba que esté completa, porque un registro incompleto genera problemas después. El correo de confirmación se envía al final, cuando el registro ya existe.',
};

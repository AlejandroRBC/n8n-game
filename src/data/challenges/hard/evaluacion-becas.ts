import type { Challenge } from '../../../types/challenge.ts';

// Fuente de verdad: docs/desafios/evaluacion-becas.md.
// TODO(decisión pendiente): 5 espacios por desafío difícil es un valor provisional
// (documento, sección 15, punto 6: cantidad de espacios por desafío).

const CONDICIONES = ['condition-verify-info', 'condition-request-complete'];

export const evaluacionBecas: Challenge = {
  id: 'hard-evaluacion-becas',
  difficulty: 'hard',
  title: 'Evaluación de becas',
  situation:
    'Un estudiante solicita una beca. El sistema revisa que la solicitud esté completa; si lo está, la evalúa y la registra como aprobada o rechazada. Si no lo está, la rechaza.',
  objective: 'Construye el workflow que decide qué pasa con cada solicitud, esté completa o no.',
  requirements: [
    'Iniciar con un formulario recibido.',
    'Comprobar si la solicitud está completa.',
    'Si lo está, guardarla y terminar con el registro completado.',
    'Si no lo está, terminar con la solicitud rechazada.',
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
      connectsTo: ['slot-eval', 'slot-no'],
      connectionCondition: { 'slot-eval': 'verdadero', 'slot-no': 'falso' },
    },
    {
      id: 'slot-eval',
      label: 'Evaluación',
      allowedCategory: 'action',
      required: true,
      position: { row: 0, col: 2 },
      connectsTo: ['slot-si'],
    },
    {
      // El nombre visible no repite la carta esperada, para no dar pistas.
      id: 'slot-si',
      label: 'Final del camino Sí',
      allowedCategory: 'result',
      required: true,
      position: { row: 0, col: 3 },
      connectsTo: [],
    },
    {
      id: 'slot-no',
      label: 'Final del camino No',
      allowedCategory: 'result',
      required: true,
      position: { row: 1, col: 2 },
      connectsTo: [],
    },
  ],
  availableCardIds: [
    'trigger-form-received',
    'trigger-email-received',
    'condition-verify-info',
    'condition-request-complete',
    'action-save-info',
    'action-query-api',
    'result-record-completed',
    'result-request-rejected',
  ],
  distractorCardIds: ['trigger-email-received', 'action-query-api'],
  evaluation: {
    requirements: [
      {
        id: 'req-trigger-form',
        kind: 'trigger',
        description: 'El trigger debe ser de tipo formulario.',
        acceptedCardIds: ['trigger-form-received'],
        failureMessage:
          'El workflow debe iniciar con un formulario recibido: las solicitudes de beca llegan por formulario.',
      },
      {
        id: 'req-condition-check',
        kind: 'condition',
        description: 'Debe haber una condición que compruebe la solicitud.',
        acceptedCardIds: CONDICIONES,
        failureMessage:
          'Falta comprobar la solicitud: sin esa condición no hay forma de separar las solicitudes completas de las incompletas.',
      },
      {
        id: 'req-save-info',
        kind: 'action',
        description: 'Debe haber una acción que guarde la solicitud.',
        acceptedCardIds: ['action-save-info'],
        failureMessage:
          'Falta guardar la solicitud: sin ese registro, la evaluación de la beca no deja constancia.',
      },
      {
        id: 'req-branch-save-true',
        kind: 'rama',
        description: 'Guardar la información debe ir en el camino Sí de la comprobación.',
        conditionCardIds: CONDICIONES,
        branch: 'verdadero',
        acceptedCardIds: ['action-save-info'],
        failureMessage:
          'La solicitud solo debe guardarse si está completa: Guardar información va en el camino «Sí» de la comprobación.',
      },
      {
        id: 'req-result-completed-true',
        kind: 'resultado',
        description: 'El registro completado debe cerrar el camino Sí.',
        conditionCardIds: CONDICIONES,
        branch: 'verdadero',
        acceptedCardIds: ['result-record-completed'],
        failureMessage:
          'El registro completado cierra el camino «Sí»: debe ir al final de la rama de las solicitudes completas.',
      },
      {
        id: 'req-result-rejected-false',
        kind: 'resultado',
        description: 'La solicitud rechazada debe cerrar el camino No.',
        conditionCardIds: CONDICIONES,
        branch: 'falso',
        acceptedCardIds: ['result-request-rejected'],
        failureMessage:
          'Una solicitud incompleta se rechaza: Solicitud rechazada debe ir al final del camino «No».',
      },
    ],
  },
  referenceSolution: {
    'slot-trigger': 'trigger-form-received',
    'slot-check': 'condition-request-complete',
    'slot-eval': 'action-save-info',
    'slot-si': 'result-record-completed',
    'slot-no': 'result-request-rejected',
  },
  explanation:
    'La solicitud entra por un formulario. La comprobación divide el flujo en dos caminos. Si la solicitud está completa (Sí), se guarda para evaluarla y ese camino termina con el registro completado. Si no lo está (No), el camino termina directamente con la solicitud rechazada, sin guardar nada incompleto. Cada rama termina en su propio resultado. Correo recibido no aplica porque las solicitudes llegan por formulario, y Consultar una API no hace falta porque no hay datos externos que obtener.',
};

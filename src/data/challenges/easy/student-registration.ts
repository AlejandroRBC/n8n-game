import type { Challenge } from '../../../types/challenge.ts';

// TODO(decisión pendiente): 3 espacios por desafío es un valor provisional
// (documento, sección 15, punto 6: cantidad de espacios por desafío).
export const studentRegistration: Challenge = {
  id: 'easy-student-registration',
  difficulty: 'easy',
  title: 'Registro de estudiantes',
  situation:
    'Un club de la universidad recibe las inscripciones de nuevos estudiantes mediante un formulario web. Hoy alguien copia los datos a mano y escribe un correo a cada persona.',
  objective:
    'Automatiza el proceso: cada inscripción debe quedar guardada y el estudiante debe recibir un correo de confirmación.',
  requirements: [
    'La automatización empieza cuando se recibe un formulario de inscripción.',
    'Los datos del estudiante deben guardarse.',
    'Después de guardarlos, se envía un correo de confirmación.',
  ],
  slots: [
    {
      id: 'slot-trigger',
      label: 'Inicio del workflow',
      allowedCategory: 'trigger',
      required: true,
      position: { row: 0, col: 0 },
      connectsTo: ['slot-save'],
    },
    {
      id: 'slot-save',
      label: 'Primera acción',
      allowedCategory: 'action',
      required: true,
      position: { row: 0, col: 1 },
      connectsTo: ['slot-email'],
    },
    {
      id: 'slot-email',
      label: 'Segunda acción',
      allowedCategory: 'action',
      required: true,
      position: { row: 0, col: 2 },
      connectsTo: [],
    },
  ],
  availableCardIds: [
    'trigger-form-received',
    'trigger-email-received',
    'action-save-info',
    'action-send-email',
    'action-query-api',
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
          'El workflow debe iniciar con un formulario recibido: las inscripciones llegan por un formulario, no por correo.',
      },
      {
        id: 'req-save-info',
        kind: 'action',
        description: 'Debe haber una acción que guarde la información.',
        acceptedCardIds: ['action-save-info'],
        failureMessage:
          'Falta guardar la información: sin esa acción, los datos de la inscripción se pierden.',
      },
      {
        id: 'req-send-email',
        kind: 'action',
        description: 'Debe haber una acción que envíe un correo.',
        acceptedCardIds: ['action-send-email'],
        failureMessage:
          'Falta enviar el correo: el estudiante no recibiría la confirmación de su inscripción.',
      },
      {
        id: 'req-order-save-before-email',
        kind: 'order',
        description: 'Guardar la información debe ir antes de enviar el correo.',
        beforeCardIds: ['action-save-info'],
        afterCardIds: ['action-send-email'],
        failureMessage:
          'El orden no es lógico: primero se guarda la inscripción y solo después se confirma por correo.',
      },
    ],
  },
  referenceSolution: {
    'slot-trigger': 'trigger-form-received',
    'slot-save': 'action-save-info',
    'slot-email': 'action-send-email',
  },
  explanation:
    'Todo workflow empieza con un trigger: aquí, el formulario recibido arranca la automatización y entrega los datos del estudiante. Luego se guarda la información para dejar constancia de la inscripción y, al final, se envía el correo de confirmación, que ya puede asegurar que el registro existe. Correo recibido no aplica porque las inscripciones no llegan por correo, y Consultar una API no es necesaria porque no hay datos externos que obtener.',
};

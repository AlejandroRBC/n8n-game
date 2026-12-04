# Solicitud de certificado
Situación: un estudiante pide un certificado llenando un formulario. El sistema debe comprobar
que la solicitud esté completa, guardarla y enviarle un correo de confirmación.
Objetivo: construir el workflow que procesa la solicitud en el orden correcto.
Requisitos visibles: iniciar con un formulario recibido; comprobar que la solicitud esté completa
antes de guardarla; guardar la solicitud; enviar un correo de confirmación.

Espacios (los cuatro obligatorios, en orden):
1. Inicio del workflow (Trigger)
2. Comprobación (Condición)
3. Primera acción (Acción)
4. Segunda acción (Acción)

Cartas correctas: Formulario recibido, Guardar información, Enviar correo.
Alternativas válidas para la condición: Verificar información y Comprobar si una solicitud está completa.
Distractores: Filtrar registros (procesamiento) y Consultar una API (acción).

Requisitos de evaluación:
R1 Contenido: trigger Formulario recibido.
   Falla: "El workflow debe iniciar con un formulario recibido: las solicitudes de certificado llegan por formulario."
R2 Condición requerida: Verificar información o Comprobar si una solicitud está completa.
   Falla: "Falta comprobar la solicitud antes de guardarla: el workflow debe verificar que esté completa."
R3 Contenido: Guardar información.
   Falla: "Falta guardar la solicitud en un registro."
R4 Contenido: Enviar correo.
   Falla: "Falta enviar el correo de confirmación al estudiante."
R5 Orden: Formulario recibido antes de la condición.
   Falla: "La comprobación debe ocurrir después de recibir el formulario."
R6 Orden: condición antes de Guardar información.
   Falla: "La solicitud debe comprobarse antes de guardarla."
R7 Orden: Guardar información antes de Enviar correo.
   Falla: "El correo de confirmación debe enviarse después de guardar la solicitud."

Puntuación: trigger 20 (R1). Acciones 20 cada una (R3 y R4). Orden y lógica 20 repartidos a partes
iguales entre R2, R5, R6 y R7 (5 cada uno).

Solución de referencia: Formulario recibido → Comprobar si una solicitud está completa →
Guardar información → Enviar correo.

Explicación: la solicitud entra por un formulario. Antes de guardarla se comprueba que esté completa,
porque un registro incompleto genera problemas después. El correo de confirmación se envía al final,
cuando el registro ya existe.

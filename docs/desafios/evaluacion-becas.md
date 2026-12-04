# Evaluación de becas
Situación: un estudiante solicita una beca. El sistema revisa que la solicitud esté completa;
si lo está, la evalúa y la registra como aprobada o rechazada. Si no lo está, la rechaza.
Objetivo: construir el workflow que decide qué pasa con cada solicitud, esté completa o no.
Requisitos visibles: iniciar con un formulario recibido; comprobar si la solicitud está completa;
si lo está, guardarla y terminar con el registro completado; si no lo está, terminar con la
solicitud rechazada.

Espacios (los cinco obligatorios):
1. Inicio del workflow (Trigger) → Comprobación.
2. Comprobación (Condición), con dos salidas: «Sí» ('verdadero') → Evaluación;
   «No» ('falso') → Final del camino No.
3. Evaluación (Acción), en la rama 'verdadero' → Final del camino Sí.
4. Final del camino Sí (Resultado), al final de la rama 'verdadero'. Se espera Registro completado.
5. Final del camino No (Resultado), al final de la rama 'falso'. Se espera Solicitud rechazada.

Los nombres visibles de los espacios de resultado no repiten el nombre de la carta esperada,
para no dar pistas durante la partida.

Modelo de ramas: el espacio de condición guarda la etiqueta de cada salida en
`connectionCondition` (destino → 'verdadero' | 'falso'). Ningún otro espacio la tiene.

Cartas correctas: Formulario recibido, Guardar información, Registro completado, Solicitud rechazada.
Alternativas válidas para la condición: Verificar información y Comprobar si una solicitud está completa.
Distractores: Correo recibido (trigger) y Consultar una API (acción).

Requisitos de evaluación:
R1 Contenido: trigger Formulario recibido.
   Falla: "El workflow debe iniciar con un formulario recibido: las solicitudes de beca llegan por formulario."
R2 Condición requerida: Verificar información o Comprobar si una solicitud está completa.
   Falla: "Falta comprobar la solicitud: sin esa condición no hay forma de separar las solicitudes completas de las incompletas."
R3 Contenido: Guardar información.
   Falla: "Falta guardar la solicitud: sin ese registro, la evaluación de la beca no deja constancia."
R4 Rama: Guardar información en la rama 'verdadero' de la condición.
   Falla: "La solicitud solo debe guardarse si está completa: Guardar información va en el camino «Sí» de la comprobación."
R5 Resultado: Registro completado al final de la rama 'verdadero'.
   Falla: "El registro completado cierra el camino «Sí»: debe ir al final de la rama de las solicitudes completas."
R6 Resultado: Solicitud rechazada al final de la rama 'falso'.
   Falla: "Una solicitud incompleta se rechaza: Solicitud rechazada debe ir al final del camino «No»."

R3 y R4 desdoblan el requisito «acción Guardar información en la rama 'verdadero'»: R3 puntúa la
acción y R4 su posición en la rama.

Rama y resultado dependen de la carta de condición: sin una condición aceptada en el espacio de
comprobación no hay ramas, así que R4, R5 y R6 no se cumplen y su error se agrupa en el de R2.
Si falta Guardar información, R4 se agrupa en el error de R3.

Puntuación: trigger 20 (R1). Acciones 40 (R3). Orden y lógica 20 repartidos a partes iguales
entre R2, R4, R5 y R6 (5 cada uno).

Solución de referencia: Formulario recibido → Comprobar si una solicitud está completa →
Sí: Guardar información → Registro completado; No: Solicitud rechazada.

Explicación: la solicitud entra por un formulario. La comprobación divide el flujo en dos caminos.
Si la solicitud está completa (Sí), se guarda para evaluarla y ese camino termina con el registro
completado. Si no lo está (No), el camino termina directamente con la solicitud rechazada, sin
guardar nada incompleto. Cada rama termina en su propio resultado. Correo recibido no aplica porque
las solicitudes llegan por formulario, y Consultar una API no hace falta porque no hay datos externos
que obtener.

# DOCUMENTO DE DISEÑO DEL SOFTWARE
# THE n8n GAME
**Juego educativo de cartas digitales para aprender automatización con n8n**

**Versión:** 1.0 – Diseño conceptual  
**Estado:** Diseño previo a implementación  
**Producto:** Aplicación interactiva para feria académica de Computación en la Nube.

---

# 1. Descripción general

## 1.1. Nombre del proyecto

**THE n8n GAME – Construye. Conecta. Automatiza.**

## 1.2. Propósito

THE n8n GAME es un juego educativo digital en el que los participantes deben resolver situaciones y problemas cotidianos mediante la construcción de workflows utilizando cartas que representan funciones y nodos de automatización de n8n.

El juego busca enseñar los fundamentos de la automatización de procesos de manera interactiva, intuitiva y entretenida, incluso a personas que nunca han utilizado n8n.

## 1.3. Objetivo principal

Permitir que un jugador comprenda cómo funciona un workflow mediante la selección, organización y combinación de cartas que representan disparadores, acciones, condiciones y procesamiento de datos.

## 1.4. Público objetivo

Estudiantes, docentes y visitantes de la feria académica de Computación en la Nube.

No se requieren conocimientos previos de programación ni experiencia utilizando n8n.

# 2. Características generales

| Característica | Definición |
|---|---|
| Modalidad | Individual |
| Plataforma | Computadora |
| Tipo de juego | Educativo, lógico y de cartas |
| Interacción | Arrastrar y soltar (Drag & Drop) |
| Construcción | Espacios predefinidos |
| Puntuación | Precisión + tiempo |
| Dificultad | Seleccionable por el jugador |
| Pistas | No disponibles |
| Validaciones | Un único intento |
| Duración objetivo | 2-5 minutos por participante |
| Finalización | Resultado y explicación del workflow en n8n |

# 3. Mecánica principal del juego

El jugador recibe una situación que representa un problema que puede resolverse mediante automatización.

Para resolverla, dispone de un conjunto limitado de cartas. Cada carta representa una función que puede formar parte de un workflow.

El jugador debe arrastrar las cartas disponibles hacia los espacios correspondientes, respetando los requisitos y la lógica del problema.

Una vez que considera que su solución está completa, puede validar el workflow.

El juego evalúa la solución, calcula la puntuación y presenta una explicación educativa.

## 3.1. Ciclo de una partida

1. **Selección de dificultad:** el jugador elige entre fácil, intermedio y difícil.
2. **Presentación del desafío:** se muestra la situación, el objetivo y los requisitos.
3. **Inicio del cronómetro:** comienza a contabilizarse el tiempo.
4. **Disponibilidad de cartas:** se presentan las cartas que pueden utilizarse.
5. **Construcción:** el jugador arrastra las cartas hacia los espacios del tablero.
6. **Revisión:** puede reorganizar, retirar o reemplazar cartas libremente.
7. **Validación:** el jugador pulsa el botón para presentar su solución definitiva.
8. **Evaluación:** el sistema calcula la precisión y la puntuación por tiempo.
9. **Resultados:** se presenta la puntuación obtenida y los errores encontrados.
10. **Aprendizaje:** se muestra el workflow correcto y su explicación equivalente en n8n.

# 4. Sistema de cartas

Las cartas son los elementos fundamentales del juego.

Cada carta debe contener:

- Nombre.
- Representación visual o icono.
- Categoría.
- Descripción breve.
- Función dentro de un workflow.
- Equivalencia con un nodo o concepto de n8n.

## 4.1. Categorías propuestas

| Categoría | Color sugerido | Función |
|---|---|---|
| Triggers | Azul | Inician la automatización |
| Acciones | Verde | Ejecutan operaciones |
| Condiciones | Amarillo | Evalúan situaciones y toman decisiones |
| Procesamiento | Morado | Transforman o preparan información |
| Resultados | Gris | Representan los resultados del proceso |

Estas categorías son una clasificación didáctica del juego y no una clasificación oficial de n8n.

## 4.2. Ejemplos de cartas

**Triggers**
- Formulario recibido.
- Correo recibido.
- Horario programado.
- Webhook recibido.

**Acciones**
- Enviar correo.
- Guardar información.
- Enviar notificación.
- Consultar una API.

**Condiciones**
- Verificar información.
- Comprobar si una solicitud está completa.
- Comparar valores.

**Procesamiento**
- Filtrar registros.
- Modificar datos.
- Combinar información.

**Resultados**
- Registro completado.
- Correo enviado.
- Solicitud rechazada.

## 4.3. Cartas distractoras

Cada desafío puede incluir cartas que no son necesarias para resolver la situación.

Su finalidad es obligar al jugador a comprender el problema y evitar que simplemente coloque todas las cartas disponibles.

Los distractores deben ser técnicamente plausibles, pero no cumplir un requisito del escenario.

No deben existir distractores que puedan considerarse soluciones alternativas válidas.

# 5. Tablero de construcción

El tablero es el espacio donde el jugador construye su workflow.

## 5.1. Funcionamiento

El tablero contiene espacios predefinidos donde deben colocarse las cartas.

Cada espacio debe establecer:

- Categoría de carta permitida.
- Posición dentro del workflow.
- Si es obligatorio u opcional.
- Relación con otros espacios.
- Condiciones de conexión, cuando corresponda.

## 5.2. Reglas de interacción

1. El jugador puede arrastrar cartas desde su inventario.
2. Cada espacio acepta las cartas compatibles con su definición.
3. No se permite colocar más de una carta en un mismo espacio.
4. El jugador puede retirar y reemplazar cartas.
5. El jugador puede reorganizar su solución antes de validarla.
6. Las cartas distractoras pueden permanecer sin utilizar.
7. El jugador no recibe pistas durante la partida.
8. La validación solamente puede realizarse una vez.

## 5.3. Evolución del tablero

Se propone que el tablero evolucione según la dificultad:

- Fácil: estructura secuencial.
- Intermedio: incorporación de condiciones.
- Difícil: incorporación de ramificaciones y múltiples caminos.

El tablero debe representar de manera comprensible la lógica de los workflows de n8n, evitando limitar todos los procesos a una secuencia lineal.

# 6. Sistema de dificultades

El jugador selecciona la dificultad antes de comenzar.

## 6.1. Nivel fácil

**Objetivo educativo:** comprender triggers y acciones.

Características:
- Workflows lineales.
- Pocas cartas disponibles.
- Pocos distractores.
- Sin condiciones.
- Problemas sencillos.

## 6.2. Nivel intermedio

**Objetivo educativo:** comprender condiciones y procesamiento de información.

Características:
- Mayor cantidad de cartas.
- Incorporación de condiciones.
- Presencia de distractores.
- Procesamiento de datos.
- Diferentes requisitos de ejecución.

## 6.3. Nivel difícil

**Objetivo educativo:** comprender workflows con múltiples caminos.

Características:
- Mayor complejidad lógica.
- Varias condiciones.
- Ramificaciones.
- Múltiples acciones.
- Diferentes resultados posibles.

# 7. Sistema de puntuación

La puntuación combina dos factores:

- Precisión de la solución.
- Tiempo de resolución.

Se propone una puntuación máxima de 100 puntos.

## 7.1. Distribución propuesta

| Criterio | Puntuación |
|---|---:|
| Selección del trigger correcto | 20 |
| Selección de acciones correctas | 40 |
| Orden y lógica del workflow | 20 |
| Rapidez de resolución | 20 |
| Total | 100 |

La puntuación debe priorizar la precisión sobre la velocidad.

Una solución incorrecta no debe obtener una puntuación superior a una solución correcta por el simple hecho de haber sido construida más rápidamente.

## 7.2. Tiempos de referencia propuestos

| Dificultad | Tiempo objetivo |
|---|---:|
| Fácil | 60 segundos |
| Intermedio | 90 segundos |
| Difícil | 120 segundos |

Estos tiempos son parámetros iniciales propuestos y deben validarse mediante pruebas de uso.

El jugador puede continuar construyendo su solución después del tiempo objetivo, pero pierde progresivamente la bonificación de rapidez.

# 8. Sistema de validación

Esta es una de las funcionalidades más importantes del juego.

Cada desafío debe disponer de una definición interna de su solución esperada y sus criterios de evaluación.

## 8.1. Reglas de validación

- Cada desafío tiene un único envío de solución.
- El jugador puede modificar su workflow libremente antes de enviarlo.
- Después de validar, no puede modificar ni volver a presentar la solución.
- El sistema compara la solución con los requisitos del desafío.
- La evaluación debe considerar selección, orden, compatibilidad y lógica.
- Las soluciones alternativas válidas deben ser aceptadas cuando cumplan los requisitos funcionales.

## 8.2. Evaluación de errores

El juego debe identificar y comunicar los errores encontrados.

Ejemplos:

- No seleccionaste un trigger para iniciar la automatización.
- Falta una acción necesaria para cumplir el objetivo.
- El orden de las acciones no respeta la lógica del proceso.
- Incorporaste una acción innecesaria.
- No contemplaste uno de los resultados requeridos.

No debe limitarse a mostrar un mensaje genérico de respuesta incorrecta.

# 9. Pantalla de resultados y aprendizaje

Después de validar, el juego presenta una pantalla final.

Debe contener:

**A. Resultado**
- Puntuación total.
- Tiempo utilizado.
- Dificultad seleccionada.
- Evaluación del workflow.

**B. Comparación**
- Workflow construido por el jugador.
- Workflow correcto de referencia.
- Identificación visual de errores.

**C. Explicación educativa**
- Explicación de cada carta.
- Función que cumple cada elemento.
- Equivalencia con nodos o conceptos de n8n.
- Explicación del orden lógico del workflow.

El propósito es que el jugador comprenda por qué la solución es correcta y cómo podría representarse utilizando n8n.

# 10. Catálogo inicial de situaciones

Se propone un catálogo de nueve escenarios candidatos, distribuidos por dificultad.

## Nivel fácil
1. Registro de estudiantes.
2. Notificaciones de correo.
3. Recordatorio de actividades.

## Nivel intermedio
4. Solicitud de certificado.
5. Gestión de pedidos.
6. Filtrado de registros.

## Nivel difícil
7. Evaluación de becas.
8. Sistema de soporte.
9. Gestión de trámites.

Estos escenarios constituyen una propuesta de contenido para desarrollar posteriormente. La cantidad definitiva de desafíos y la selección del catálogo inicial todavía están pendientes de aprobación.

# 11. Requisitos funcionales

| Código | Requisito |
|---|---|
| RF-01 | El sistema debe permitir seleccionar una dificultad. |
| RF-02 | El sistema debe presentar un desafío según la dificultad elegida. |
| RF-03 | El sistema debe mostrar las cartas disponibles. |
| RF-04 | El sistema debe permitir arrastrar y soltar cartas. |
| RF-05 | El sistema debe permitir retirar y reorganizar cartas. |
| RF-06 | El sistema debe verificar la compatibilidad entre cartas y espacios. |
| RF-07 | El sistema debe iniciar y controlar un cronómetro. |
| RF-08 | El sistema debe permitir una única validación por partida. |
| RF-09 | El sistema debe evaluar la solución presentada. |
| RF-10 | El sistema debe calcular la puntuación final. |
| RF-11 | El sistema debe identificar y explicar errores. |
| RF-12 | El sistema debe mostrar el workflow correcto. |
| RF-13 | El sistema debe mostrar la equivalencia con n8n. |
| RF-14 | El sistema debe permitir iniciar una nueva partida. |

# 12. Requisitos no funcionales

**Usabilidad**
- Interfaz intuitiva y comprensible.
- Instrucciones breves.
- Interacción sencilla mediante arrastrar y soltar.
- Diseño visual consistente entre cartas y tablero.

**Rendimiento**
- Respuesta rápida al mover cartas.
- Validación inmediata de la solución.
- Transiciones ágiles entre pantallas.

**Compatibilidad**
- Orientación a computadoras de escritorio.
- Compatibilidad con navegadores web modernos.
- Interfaz adaptada a las dimensiones de la pantalla disponible.

**Fiabilidad**
- El sistema debe impedir validaciones duplicadas.
- El cronómetro debe funcionar de forma consistente.
- La puntuación debe calcularse de manera reproducible.

**Mantenibilidad**
- Los desafíos deben poder ampliarse sin modificar las reglas generales del juego.
- Las cartas deben ser reutilizables.
- Los criterios de evaluación deben poder definirse individualmente para cada desafío.

# 13. Alcance de la primera versión

La primera versión debe concentrarse en la experiencia central del juego:

1. Selección de dificultad.
2. Presentación de desafíos.
3. Sistema de cartas.
4. Tablero de construcción.
5. Interacción Drag & Drop.
6. Cronómetro.
7. Validación única.
8. Evaluación y puntuación.
9. Pantalla de resultados.
10. Explicación de equivalencias con n8n.

No se establece como requisito inicial ejecutar automáticamente los workflows dentro de una instancia real de n8n. La prioridad es enseñar y evaluar la construcción lógica de automatizaciones.

# 14. Criterios de aceptación

La versión inicial se considerará funcional cuando:

- Un visitante pueda iniciar una partida sin asistencia técnica.
- Pueda comprender la situación presentada.
- Pueda seleccionar y colocar cartas en el tablero.
- Pueda reorganizar su solución antes de validarla.
- El cronómetro registre correctamente el tiempo.
- El sistema impida una segunda validación.
- La evaluación identifique correctamente una solución válida o incorrecta.
- La puntuación sea consistente con los criterios establecidos.
- Se muestre la solución correcta después de validar.
- Se explique la relación entre las cartas y los conceptos de n8n.
- Se pueda iniciar una nueva partida sin conservar accidentalmente la solución anterior.

# 15. Decisiones pendientes de aprobación

Los siguientes aspectos todavía deben definirse antes de cerrar el diseño definitivo:

1. Cantidad definitiva de desafíos: 6, 9 o 12.
2. Temática predominante de los escenarios.
3. Uso de nombres amigables, nombres técnicos de n8n o una combinación.
4. Distribución definitiva de los puntos.
5. Fórmula exacta para calcular la bonificación de tiempo.
6. Cantidad de espacios por desafío.
7. Modelo definitivo para representar las ramificaciones.
8. Diseño visual de la interfaz.
9. Tecnología y arquitectura de implementación.

---

# 16. Visión final del producto

THE n8n GAME busca transformar el aprendizaje de n8n en una experiencia práctica, competitiva y accesible.

El visitante no será un espectador de una demostración tecnológica: será el protagonista de una automatización.

La experiencia debe permitirle comprender que detrás de cada proceso automatizado existen eventos que lo inician, acciones que se ejecutan, condiciones que determinan decisiones y resultados que se producen.

**Construye. Conecta. Automatiza.**

**THE n8n GAME: aprende automatización jugando.**
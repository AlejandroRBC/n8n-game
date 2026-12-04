# THE n8n GAME — Guía de proyecto para Claude Code

> Juego educativo de cartas digitales para aprender automatización con n8n.
> Se ejecuta **100 % en local** en la computadora de la feria. Sin backend, sin servicios externos, sin despliegue en la nube.

El documento de diseño completo está en `docs/DocumentoDelJuego.md`. Es la fuente de verdad funcional. Si este archivo y el documento de diseño se contradicen, **pregunta antes de decidir**.

---

## 1. Stack tecnológico

| Capa | Tecnología | Notas |
|---|---|---|
| Runtime | **Node.js 20 LTS o superior** | Solo para desarrollo y build. |
| Framework | **React + TypeScript + Vite** | SPA. Última versión estable. |
| Drag & Drop | **@dnd-kit/core** | Zonas de soltado con reglas de compatibilidad. |
| Estado | **Zustand** | Un único store para la partida. |
| Estilos | **Tailwind CSS** (plugin `@tailwindcss/vite`) | Colores por categoría como tokens del tema. |
| Animaciones | **Framer Motion** (opcional) | Solo transiciones y feedback al soltar. |
| Iconos | **lucide-react** | Paquete local, sin CDN. |
| Fuentes | **@fontsource/\*** | Autoalojadas, sin Google Fonts. |
| Pruebas | **Vitest** | Obligatorias para `src/engine`. |
| Calidad | **ESLint + Prettier** | Sin advertencias al cerrar una tarea. |

### Qué NO se usa (decisión del proyecto)

- Nada de Vercel, Netlify, Cloudflare Pages ni ningún hosting.
- Nada de Supabase, Firebase ni otra base de datos o BaaS.
- Nada de backend propio (Express, Fastify, etc.) en la v1.
- Nada de CDN, fuentes remotas, analítica ni llamadas de red en tiempo de ejecución. El juego debe funcionar **sin internet**.
- No ejecutar workflows reales en n8n (ver sección 13 del documento de diseño).

### Cómo se ejecuta

```bash
npm install
npm run dev        # desarrollo, http://localhost:5173
npm run build      # genera dist/
npm run preview    # sirve dist/ en local; usar este modo en la feria
npm run test       # Vitest
npm run lint
```

En la feria: `npm run build && npm run preview`, navegador en pantalla completa (F11).

---

## 2. Estructura de carpetas

```
the-n8n-game/
├── CLAUDE.md                     # este archivo
├── README.md                     # cómo instalar y correr el juego
├── docs/
│   └── DocumentoDelJuego.md      # documento de diseño (fuente de verdad)
├── public/                       # recursos estáticos (favicon, imágenes)
├── src/
│   ├── main.tsx                  # punto de entrada
│   ├── App.tsx                   # navegación entre pantallas según el store
│   ├── types/                    # tipos TypeScript compartidos
│   │   ├── card.ts
│   │   ├── challenge.ts
│   │   ├── board.ts
│   │   └── game.ts
│   ├── data/                     # CONTENIDO del juego (datos, no lógica)
│   │   ├── cards/                # catálogo de cartas reutilizables
│   │   │   ├── triggers.ts
│   │   │   ├── actions.ts
│   │   │   ├── conditions.ts
│   │   │   ├── processing.ts
│   │   │   ├── results.ts
│   │   │   └── index.ts
│   │   ├── challenges/           # un archivo por desafío
│   │   │   ├── easy/
│   │   │   ├── medium/
│   │   │   ├── hard/
│   │   │   └── index.ts
│   │   └── n8n-equivalences.ts   # carta → nodo/concepto de n8n + explicación
│   ├── engine/                   # LÓGICA PURA, sin React
│   │   ├── validateSolution.ts   # evalúa la solución contra los requisitos
│   │   ├── scoring.ts            # calcula la puntuación
│   │   ├── scoring.config.ts     # pesos y parámetros de tiempo (configurable)
│   │   ├── errors.ts             # generación de errores explicados
│   │   └── compatibility.ts      # carta ↔ espacio
│   ├── store/
│   │   └── gameStore.ts          # estado de la partida (Zustand)
│   ├── screens/
│   │   ├── DifficultyScreen.tsx
│   │   ├── ChallengeScreen.tsx
│   │   └── ResultsScreen.tsx
│   ├── components/
│   │   ├── cards/                # Card, CardInventory, CardOverlay
│   │   ├── board/                # Board, Slot, Connectors (SVG)
│   │   ├── results/              # WorkflowComparison, ErrorList, N8nExplanation
│   │   └── ui/                   # Button, Timer, Badge, etc.
│   ├── hooks/                    # useTimer, useDragAndDrop, etc.
│   ├── styles/
│   │   └── index.css             # Tailwind + tokens de tema
│   └── utils/
├── tests/
│   ├── engine/                   # pruebas de validación y puntuación
│   └── data/                     # integridad de cartas y desafíos
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── eslint.config.js
```

### Responsabilidad de cada carpeta

- **`data/`**: solo datos tipados. Ampliar el catálogo de desafíos debe hacerse **únicamente aquí**, sin tocar `engine/` ni `components/`.
- **`engine/`**: funciones puras y deterministas. **Prohibido** importar React, Zustand, el DOM o `Date.now()` dentro de estas funciones. El tiempo entra como parámetro.
- **`store/`**: estado de la partida y transiciones. Orquesta, no calcula puntajes.
- **`screens/` y `components/`**: solo presentación e interacción. Sin reglas de negocio.

---

## 3. Modelo de datos (referencia)

Los tipos concretos viven en `src/types/`. Esta es la forma esperada:

```ts
type Category = 'trigger' | 'action' | 'condition' | 'processing' | 'result';
type Difficulty = 'easy' | 'medium' | 'hard';

interface Card {
  id: string;
  name: string;
  icon: string;               // nombre de icono de lucide-react
  category: Category;
  description: string;
  workflowRole: string;       // función dentro de un workflow
  n8nEquivalence: string;     // id en n8n-equivalences.ts
}

interface Slot {
  id: string;
  allowedCategory: Category;
  required: boolean;
  position: { row: number; col: number };
  connectsTo: string[];       // ids de espacios siguientes (soporta ramificación)
  connectionCondition?: string; // p. ej. "verdadero" / "falso"
}

interface Challenge {
  id: string;
  difficulty: Difficulty;
  title: string;
  situation: string;
  objective: string;
  requirements: string[];     // texto mostrado al jugador
  slots: Slot[];
  availableCardIds: string[];
  distractorCardIds: string[];
  evaluation: EvaluationRules; // criterios propios del desafío
  referenceSolution: Record<string, string>; // slotId → cardId (solo para mostrar)
  explanation: string;        // orden lógico del workflow
}
```

---

## 4. Reglas para Claude Code

### 4.1 Proceso de trabajo

1. **Lee `docs/DocumentoDelJuego.md`** antes de implementar cualquier funcionalidad nueva.
2. Trabaja en **tareas pequeñas y verificables**. Al terminar cada una, ejecuta `npm run lint`, `npm run test` y `npm run build`, y corrige lo que falle.
3. Antes de crear un archivo nuevo, comprueba que no exista algo reutilizable.
4. **No inventes decisiones pendientes** (documento, sección 15). Si una tarea depende de una, impleméntala como **parámetro configurable** con un valor provisional marcado `// TODO(decisión pendiente)` y avísame.
5. No añadas dependencias sin justificarlo. Antes de instalar un paquete, indica cuál y por qué.
6. Si algo del diseño es ambiguo, **pregunta** en lugar de suponer.

### 4.2 Alcance de la v1

Implementar: selección de dificultad, presentación de desafíos, sistema de cartas, tablero, Drag & Drop, cronómetro, validación única, evaluación y puntuación, pantalla de resultados y explicación de equivalencias con n8n.

**Fuera de alcance** en la v1: ejecución real de n8n, backend, base de datos, autenticación, ranking, modo multijugador, soporte móvil.

### 4.3 Reglas de juego que el código debe garantizar

- **Una única validación por partida.** El store debe bloquear un segundo envío (`status` pasa a `'validated'` y las acciones de edición se ignoran). La interfaz además deshabilita el botón.
- **Sin pistas** durante la partida.
- **Un espacio = una carta.** Un espacio solo acepta cartas de su `allowedCategory`.
- El jugador puede **retirar, reemplazar y reorganizar** libremente antes de validar.
- Las cartas distractoras pueden quedar sin usar.
- Una nueva partida **reinicia todo el estado**; no se conserva nada de la anterior.
- **Sin persistencia**: no usar `localStorage`, `sessionStorage` ni IndexedDB para el estado de la partida.
- Cada carta solo puede colocarse una vez en el tablero. El motor y el store deben rechazar un segundo uso.

### 4.4 Validación y puntuación

- Validar por **requisitos funcionales** (por ejemplo, "el trigger debe ser de tipo formulario", "A debe ir antes que B"), **no** por igualdad exacta con `referenceSolution`. Las soluciones alternativas válidas deben aceptarse.
- `referenceSolution` solo sirve para **mostrar** la solución correcta en resultados.
- Los distractores deben ser plausibles pero **nunca** una alternativa válida. Al crear un desafío, comprueba que ningún distractor satisfaga un requisito.
- Los errores deben ser **específicos y explicados**, nunca un "incorrecto" genérico. Ejemplos: falta el trigger, falta una acción necesaria, orden ilógico, acción innecesaria, resultado no contemplado.
- Distribución base (en `scoring.config.ts`, no hardcodeada en la lógica):

| Criterio | Puntos |
|---|---:|
| Trigger correcto | 20 |
| Acciones correctas | 40 |
| Orden y lógica | 20 |
| Rapidez | 20 |
| **Total** | **100** |

- **Precisión sobre velocidad**: los puntos de rapidez se multiplican por la proporción de precisión alcanzada. Una solución incorrecta nunca debe superar a una correcta por haber sido más rápida.
- Tiempos objetivo provisionales: fácil 60 s, intermedio 90 s, difícil 120 s (configurables). Pasado el objetivo, la bonificación se reduce progresivamente, sin llegar a impedir terminar la partida.
- La fórmula exacta de la bonificación es una **decisión pendiente**: usar una decaída lineal provisional y dejarla aislada en una sola función.
- Condiciones, procesamiento y resultados se evalúan con tipos de requisito adicionales (ver paso 7). No implementar sin la propuesta aprobada.

### 4.5 Cronómetro

- Basado en **timestamps** (`startedAt`, `finishedAt`), no en acumular ticks de `setInterval`.
- El intervalo solo sirve para refrescar la vista; el tiempo real se calcula por diferencia.
- Debe ser consistente aunque la pestaña pierda el foco.
- Se detiene al validar.

### 4.6 Convenciones de código

- **TypeScript estricto** (`strict: true`). Prohibido `any`; usa `unknown` y estrecha el tipo.
- Componentes funcionales con hooks. Un componente por archivo, nombre en `PascalCase`.
- Idioma: identificadores, nombres de archivo y comentarios técnicos en español. Textos visibles para el jugador en español. Nombres de librerías y APIs externas (React, Zustand, dnd-kit, etc.) sin traducir.
- Los textos de interfaz y contenido pedagógico viven en `data/` o en constantes, no dispersos en JSX.
- Funciones pequeñas, con una sola responsabilidad. Evitar archivos de más de ~250 líneas.
- Estilos con clases de Tailwind y tokens del tema. Los colores por categoría se definen **una sola vez**:

| Categoría | Color |
|---|---|
| Triggers | Azul |
| Acciones | Verde |
| Condiciones | Amarillo |
| Procesamiento | Morado |
| Resultados | Gris |

- No depender solo del color para distinguir categorías: incluir icono y etiqueta.

### 4.7 Pruebas

- Toda función de `src/engine/` debe tener pruebas en `tests/engine/`.
- Casos mínimos por desafío: solución correcta, solución alternativa válida (si existe), trigger faltante, acción faltante, orden incorrecto, acción innecesaria, solución vacía.
- Prueba de integridad de datos: todos los `cardId` referenciados existen, cada espacio tiene al menos una carta compatible disponible, ningún distractor resuelve un requisito.
- La puntuación debe ser **reproducible**: mismas entradas, mismo resultado.

### 4.8 Interfaz y rendimiento

- Diseñada para **escritorio** y navegadores modernos (Chrome/Edge/Firefox), en pantalla completa.
- Respuesta inmediata al arrastrar. Sin retardos perceptibles en la validación.
- Instrucciones breves. Un visitante debe poder jugar **sin asistencia técnica**.
- Funcionamiento **offline**: ningún recurso externo.

### 4.9 Contenido pedagógico

- Cada carta debe tener su equivalencia con un nodo o concepto de n8n en `n8n-equivalences.ts` (nombre del nodo, qué hace, por qué se usa).
- Las categorías (Triggers, Acciones, etc.) son una **clasificación didáctica**, no oficial de n8n. Cuando se muestre, aclararlo.
- Nombres de cartas: usar nombres amigables con su nombre técnico de n8n al lado, hasta que se decida la convención definitiva.

### 4.10 Lo que Claude Code no debe hacer

- No subir código ni datos a ningún servicio externo.
- No ejecutar comandos destructivos (`rm -rf`, `git reset --hard`, `git push --force`) sin confirmación.
- No modificar `docs/DocumentoDelJuego.md` salvo petición explícita.
- No reescribir archivos completos para cambios pequeños; editar solo lo necesario.
- No dejar `console.log`, código muerto ni `TODO` sin explicación.

---

## 5. Definición de "terminado" para una tarea

- [ ] Cumple el requisito (RF-xx) o criterio de aceptación que se pidió.
- [ ] `npm run lint` sin errores.
- [ ] `npm run test` en verde.
- [ ] `npm run build` termina sin errores.
- [ ] Sin dependencias nuevas sin justificar.
- [ ] Probado a mano en `npm run dev` en el flujo afectado.
- [ ] Resumen breve de lo cambiado y de cualquier decisión pendiente tocada.

---

## 6. Orden de implementación sugerido

1. **Andamiaje**: Vite + React + TS + Tailwind + Vitest + ESLint, estructura de carpetas.
2. **Tipos y datos**: `types/`, catálogo mínimo de cartas y **un desafío fácil completo**.
3. **Motor**: compatibilidad, validación, puntuación, con pruebas.
4. **Store**: flujo de partida, cronómetro y bloqueo de validación única.
5. **Interfaz mínima de punta a punta**: dificultad → desafío con Drag & Drop → resultados.
6. **Resultados completos**: comparación visual, errores explicados y equivalencias n8n.
7. **Dificultad intermedia**: condiciones y procesamiento.
8. **Dificultad difícil**: ramificaciones y múltiples caminos (conectores SVG).
9. **Resto del catálogo** de desafíos (los 9 propuestos, pendientes de aprobación).
10. **Pulido visual** y prueba con usuarios reales para ajustar tiempos.

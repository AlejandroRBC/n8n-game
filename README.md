# THE n8n GAME

Juego educativo de cartas para aprender automatización con n8n. Funciona 100 % en local y sin internet.

## Requisitos

- Node.js 20 o superior.

## Instalación y uso

```bash
npm install
npm run dev        # desarrollo en http://localhost:5173
npm run build      # genera dist/
npm run preview    # sirve dist/ en local (modo feria) en http://localhost:4173
npm run test       # pruebas (Vitest)
npm run lint       # ESLint
npm run format     # Prettier
```

En la feria: `npm run build && npm run preview`, y luego abrir el navegador en pantalla completa (F11).

La guía del proyecto está en `CLAUDE.MD` y el diseño en `docs/DocumentoDelJuego.md`.

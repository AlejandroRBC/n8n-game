import { describe, expect, it } from 'vitest';

// Prueba de humo: los módulos del motor se cargan en Node, sin DOM ni React.
// Se reemplaza por las pruebas reales del motor en el paso 3.
describe('andamiaje del motor', () => {
  it('carga los módulos de src/engine en un entorno sin navegador', async () => {
    const modulos = await Promise.all([
      import('../../src/engine/compatibility.ts'),
      import('../../src/engine/validateSolution.ts'),
      import('../../src/engine/scoring.ts'),
      import('../../src/engine/scoring.config.ts'),
      import('../../src/engine/errors.ts'),
    ]);
    expect(modulos).toHaveLength(5);
  });
});

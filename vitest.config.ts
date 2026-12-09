import { defineConfig } from 'vitest/config';

// Configuración propia de las pruebas: no reutiliza vite.config.ts, que consulta GitHub al cargarse.
export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});

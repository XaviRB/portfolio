import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

// Unit tests for the Mandelbrot Maps explorer (src/app/mandelbrot): the deep-zoom
// maths, URL-hash parsing, wheel zoom and iteration snapping. Kept separate from
// next.config.mjs, which Vitest doesn't read.
export default defineConfig({
  resolve: {
    alias: {
      // Force double.js to its ESM build, which exposes `Double` as a named
      // export. Under Vitest's Node resolution the default (CJS `main`) build
      // exposes it differently and `new Double()` throws "not a constructor".
      // The browser bundle already uses this ESM build via the `module` field.
      'double.js': fileURLToPath(
        new URL('./node_modules/double.js/dist/double.esm.js', import.meta.url),
      ),
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});

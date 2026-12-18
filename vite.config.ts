import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// El build genera un único dist/index.html autocontenido (JS inline, sin assets externos).
export default defineConfig({
  base: './',
  plugins: [viteSingleFile()],
  build: { target: 'es2020', chunkSizeWarningLimit: 4000 },
});

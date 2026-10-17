import { defineConfig } from 'vite';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  // Chemins relatifs : obligatoire pour charger dist/index.html via file:// dans Electron
  base: './',
  resolve: {
    alias: {
      // Raccourci vers le dossier du moteur : import '@/src/Game.js'
      '@': fileURLToPath(new URL('./engine', import.meta.url)),
    },
  },
  // Les fichiers audio / images sont traités comme des assets (hash + copie dans dist/)
  assetsInclude: ['**/*.ogg', '**/*.mp3', '**/*.wav'],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    chunkSizeWarningLimit: 800,
  },
  server: {
    port: 5173,
    open: false,
  },
});

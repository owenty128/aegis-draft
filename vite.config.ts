import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const norm = id.replace(/\\/g, '/');
          if (norm.includes('node_modules')) return 'vendor';
          if (norm.endsWith('/src/data/heroes.json')) return 'data-heroes';
          if (norm.endsWith('/src/data/items.json')) return 'data-items';
          if (norm.endsWith('/src/data/matchups.json')) return 'data-matchups';
        },
      },
    },
  },
});
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist',
    sourcemap: true,
    rollupOptions: {
      input: {
        popup: 'popup.html',
        devtools: 'devtools.html',
        background: 'src/ui/background/background.ts'
      }
    }
  },
  server: {
    port: 3000
  }
});
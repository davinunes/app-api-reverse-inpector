import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import chromeExtension from 'vite-plugin-chrome-extension';

export default defineConfig({
  plugins: [
    react(),
    chromeExtension({
      manifest: {
        manifest_version: 3,
        name: 'AREA - API Reverse Engineering Assistant',
        version: '0.1.0',
        description: 'Capture, inspect, sanitize and export HTTP calls for API reverse engineering',
        permissions: ['debugger', 'storage', 'downloads', 'activeTab', 'scripting'],
        host_permissions: ['<all_urls>'],
        background: {
          service_worker: 'background.js',
          type: 'module'
        },
        action: {
          default_popup: 'popup.html',
          default_title: 'AREA'
        },
        devtools_page: 'devtools.html',
        icons: {
          16: 'icons/icon-16.png',
          48: 'icons/icon-48.png',
          128: 'icons/icon-128.png'
        }
      }
    })
  ],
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
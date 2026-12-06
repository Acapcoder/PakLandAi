import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    fs: { allow: ['..'] },
    // allow the sandbox preview host (e.g. 5173-xxxx.e2b.app) and the local host
    allowedHosts: process.env.VITE_ALLOWED_HOSTS
      ? process.env.VITE_ALLOWED_HOSTS.split(',')
      : true,
    proxy: { '/api': 'http://127.0.0.1:8000' },
  },
});

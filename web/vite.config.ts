import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Visible en la red local para probar desde el celular (misma wifi).
    host: true,
    proxy: { '/api': 'http://localhost:3000' },
  },
});

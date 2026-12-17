import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/iron-app/',
  plugins: [react()],
  build: { chunkSizeWarningLimit: 1600 },
});

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite 8 bundles with Rolldown for dev and production.
export default defineConfig({
  plugins: [react()],
});

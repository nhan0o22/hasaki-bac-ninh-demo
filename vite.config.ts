import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  base: mode === 'pages' ? (process.env.PAGES_BASE ?? './') : '/',
  build: { outDir: mode === 'pages' ? 'dist-pages' : 'dist' },
}));

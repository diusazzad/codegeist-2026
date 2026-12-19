import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './',
  resolve: {
    alias: [
      {
        find: /^@launchtruth\/(.*)\.js$/,
        replacement: `${path.resolve(__dirname, '../../src')}/$1.ts`,
      },
      {
        find: '@launchtruth',
        replacement: path.resolve(__dirname, '../../src'),
      },
    ],
  },
  build: {
    outDir: 'build',
    emptyOutDir: true,
  },
});

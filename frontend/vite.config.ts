import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

// VITE_BASE lets GitHub Pages project sites deploy under e.g. /rusthub/.
// Local development defaults to /.
export default defineConfig({
  base: process.env.VITE_BASE || '/',
  plugins: [react(), tailwindcss()],
  server: {
    fs: {
      // Project data lives in ../../data (outside the frontend root) and is
      // bundled at build time; the dev server must be allowed to serve it.
      allow: [path.resolve(rootDir, '..'), rootDir],
    },
  },
});

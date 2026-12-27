import { defineConfig } from 'vite';

// base './' keeps asset URLs relative so the build works at a domain root and under a GitHub Pages sub-path.
export default defineConfig({
  base: './',
  server: { host: '0.0.0.0', port: 3000, strictPort: true },
  preview: { host: '0.0.0.0', port: 3000 },
  build: { target: 'es2020', chunkSizeWarningLimit: 2000 },
});

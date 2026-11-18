// One static site per restaurant. scripts/build-demo.ts sets SLUG, DEMO_BASE and DEMO_OUT.
import preact from '@astrojs/preact';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';

export default defineConfig({
  base: process.env.DEMO_BASE ?? '/',
  outDir: process.env.DEMO_OUT ?? './dist',
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [preact()],
  vite: { plugins: [tailwindcss()] },
  devToolbar: { enabled: false },
});

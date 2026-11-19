// One static site per restaurant. scripts/build-demo.ts sets SLUG, DEMO_BASE and DEMO_OUT.
import preact from '@astrojs/preact';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';

export default defineConfig({
  base: process.env.DEMO_BASE ?? '/',
  outDir: process.env.DEMO_OUT ?? './dist',
  // demo:batch workers link one node_modules; each keeps its own caches (scripts/lib/build.ts).
  ...(process.env.DEMO_CACHE && { cacheDir: `${process.env.DEMO_CACHE}/astro` }),
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [preact()],
  vite: {
    plugins: [tailwindcss()],
    ...(process.env.DEMO_CACHE && { cacheDir: `${process.env.DEMO_CACHE}/vite` }),
  },
  devToolbar: { enabled: false },
});

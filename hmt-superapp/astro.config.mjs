import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

// Di server pengembangan, semua /app/* dilayani satu halaman SPA,
// sama seperti rewrite di vercel.json.
const spaFallback = {
  name: 'spa-fallback',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      const path = (req.url ?? '').split('?')[0];
      if (/^\/app(\/|$)/.test(path) && !/\.[a-z0-9]+$/i.test(path)) req.url = '/app';
      next();
    });
  },
};

export default defineConfig({
  site: 'https://hmt-superapp.vercel.app',
  integrations: [react()],
  build: { format: 'file' },
  trailingSlash: 'ignore',
  vite: { plugins: [tailwindcss(), spaFallback] },
});

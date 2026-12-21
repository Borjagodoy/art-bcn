// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import textos from './src/lib/textos.json' with { type: 'json' };

// Páginas marcadas como "ocultar en Google" en Storyblok (las escribe scripts/storyblok/bajar.mjs).
const seo = /** @type {any} */ (textos).seo ?? {};
const ocultas = new Set(seo.noindex_rutas ?? []);

// Cambia aquí el dominio definitivo cuando esté decidido el hosting.
export const SITE = 'https://www.artistsbcn.com';

export default defineConfig({
  site: SITE,
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'always' },
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
  integrations: [
    sitemap({
      i18n: { defaultLocale: 'es', locales: { es: 'es-ES', en: 'en-GB' } },
      filter: (page) => !seo.noindex_todo && !page.includes('/404') && !ocultas.has(new URL(page).pathname),
    }),
  ],
});

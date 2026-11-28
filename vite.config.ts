import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { INTERNAL_ROUTES } from './utils/routes';

/**
 * Completa %SITE_URL% en index.html (enlaces absolutos para la vista previa al compartir).
 * En Netlify se usa la variable URL que el build trae por defecto; en local queda vacía.
 */
const siteUrl = (fallback: string): Plugin => ({
  name: 'atlas-site-url',
  transformIndexHtml: (html) => html.split('%SITE_URL%').join((process.env.URL || fallback).replace(/\/$/, '')),
});

/**
 * Genera robots.txt y sitemap.xml al compilar. El sitemap necesita la URL pública del sitio
 * (en Netlify llega en la variable URL); sin ella solo se genera robots.txt.
 */
const seoFiles = (fallback: string): Plugin => ({
  name: 'atlas-seo-files',
  apply: 'build',
  generateBundle() {
    const base = (process.env.URL || fallback).replace(/\/$/, '');
    const robots = ['User-agent: *', 'Allow: /'];
    if (base) {
      const today = new Date().toISOString().slice(0, 10);
      const urls = INTERNAL_ROUTES.map(
        (route) => `  <url>\n    <loc>${base}${route}</loc>\n    <lastmod>${today}</lastmod>\n  </url>`
      ).join('\n');
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
      });
      robots.push('', `Sitemap: ${base}/sitemap.xml`);
    } else {
      this.warn('Sin URL del sitio (variable URL o SITE_URL): no se generó sitemap.xml.');
    }
    this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robots.join('\n') + '\n' });
  },
});

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    return {
      server: {
        port: 3000,
        host: '0.0.0.0',
        proxy: {
          '/api': {
            target: 'http://127.0.0.1:3001',
            changeOrigin: true,
          }
        }
      },
      plugins: [react(), siteUrl(env.SITE_URL || ''), seoFiles(env.SITE_URL || '')],
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});

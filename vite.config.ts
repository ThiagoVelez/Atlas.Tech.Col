import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { INTERNAL_ROUTES, NOINDEX_ROUTES } from './utils/routes';

/**
 * Completa %SITE_URL% en index.html (enlaces absolutos para la vista previa al compartir).
 * En Netlify se usa la variable URL que el build trae por defecto; en local queda vacía.
 */
const siteUrl = (fallback: string): Plugin => ({
  name: 'atlas-site-url',
  transformIndexHtml: (html) => html.split('%SITE_URL%').join((process.env.URL || fallback).replace(/\/$/, '')),
});

/**
 * Genera robots.txt, sitemap.xml y _redirects (Netlify) al compilar. El sitemap necesita la URL pública del sitio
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
      const urls = INTERNAL_ROUTES.filter((route) => !NOINDEX_ROUTES.includes(route)).map(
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

    // Aplicación de una sola página: cada página real carga index.html con estado 200.
    // Netlify lee _redirects antes que netlify.toml, donde queda la regla 404 para lo demás.
    const redirects = INTERNAL_ROUTES.filter((route) => route !== '/').map((route) => `${route}  /index.html  200`);
    this.emitFile({ type: 'asset', fileName: '_redirects', source: redirects.join('\n') + '\n' });
  },
});

/**
 * Cloudflare Web Analytics (sin cookies, no guarda datos personales). Solo se agrega al compilar
 * si existe la variable CF_ANALYTICS_TOKEN con un token válido; sin ella el sitio no mide nada.
 */
const analytics = (token: string): Plugin => ({
  name: 'atlas-analytics',
  apply: 'build',
  transformIndexHtml(html) {
    if (!token) return html;
    if (!/^[a-f0-9]{32}$/i.test(token)) {
      console.warn('CF_ANALYTICS_TOKEN no tiene el formato esperado (32 caracteres hexadecimales): no se agregó la medición.');
      return html;
    }
    const tag = `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "${token}"}'></script>`;
    return html.replace('</body>', `  ${tag}\n  </body>`);
  },
});

/**
 * Política de seguridad de contenido: solo se ejecuta JavaScript del propio sitio (y el contador
 * de Cloudflare). Cada origen externo está justificado:
 * - fonts.googleapis.com / fonts.gstatic.com: tipografías.
 * - static.cloudflareinsights.com / cloudflareinsights.com: medición de visitas (si está activa).
 * - raw.githack.com → raw.githubusercontent.com (redirige): iluminación (HDR) del laboratorio
 *   de química 3D (@react-three/drei). Solo descarga datos; no permite ejecutar scripts.
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self' https://static.cloudflareinsights.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob:",
  "connect-src 'self' https://cloudflareinsights.com https://raw.githack.com https://raw.githubusercontent.com",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

/** Cabeceras de seguridad para todas las páginas (Netlify y `npm run preview`). */
const SECURITY_HEADERS: Record<string, string> = {
  'Content-Security-Policy': CSP,
  // Evita que otro sitio muestre esta página dentro de un iframe (clickjacking).
  'X-Frame-Options': 'DENY',
  // El navegador no adivina el tipo de archivo: un archivo se interpreta solo como lo que es.
  'X-Content-Type-Options': 'nosniff',
  // Al salir hacia otro sitio solo se comparte el dominio, no la ruta completa.
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  // El sitio no usa cámara, micrófono, ubicación ni pagos: se bloquean.
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  // Las ventanas abiertas desde otro sitio no pueden controlar esta pestaña.
  'Cross-Origin-Opener-Policy': 'same-origin',
};

/** Genera dist/_headers para Netlify a partir de SECURITY_HEADERS (una sola fuente). */
const netlifyHeaders = (): Plugin => ({
  name: 'atlas-netlify-headers',
  apply: 'build',
  generateBundle() {
    const lines = ['/*'];
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) lines.push(`  ${name}: ${value}`);
    // Solo HTTPS durante un año (en local no aplica: por eso no va en la vista previa).
    lines.push('  Strict-Transport-Security: max-age=31536000; includeSubDomains');
    // Los archivos de Vite llevan hash en el nombre: se pueden guardar en caché mucho tiempo.
    lines.push('', '/assets/*', '  Cache-Control: public, max-age=31536000, immutable');
    this.emitFile({ type: 'asset', fileName: '_headers', source: lines.join('\n') + '\n' });
  },
});

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    return {
      server: {
        port: 3000,
        // Solo este computador. Para probar desde el celular en la misma red: DEV_HOST=0.0.0.0 npm run dev
        // (expone el servidor de desarrollo y el backend local a toda la red WiFi).
        host: process.env.DEV_HOST || 'localhost',
        proxy: {
          '/api': {
            target: 'http://127.0.0.1:3001',
            changeOrigin: true,
          }
        }
      },
      preview: {
        headers: SECURITY_HEADERS,
      },
      plugins: [
        react(),
        siteUrl(env.SITE_URL || ''),
        seoFiles(env.SITE_URL || ''),
        netlifyHeaders(),
        analytics(process.env.CF_ANALYTICS_TOKEN || env.CF_ANALYTICS_TOKEN || ''),
      ],
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});

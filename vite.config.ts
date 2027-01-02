import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { INTERNAL_ROUTES, NOINDEX_ROUTES } from './utils/routes';
import { COFFEEWORKS_CARGO_URL, countCoffeeWorksApps } from './content/estadisticas';
import { appSystems, BASE_APPS, type DesktopApp } from './content/descargas';
import { parseLatestRelease, releasesApiUrl, type ReleaseInfo } from './content/release';
import { readdirSync, readFileSync } from 'fs';
import { findSecrets } from './scripts/secret-patterns.mjs';

/**
 * Guardia del build: detiene la publicación si una key de IA podría terminar en la página.
 * 1. Ninguna variable VITE_* (las únicas que llegan al navegador) puede contener una key.
 * 2. Al terminar, revisa cada archivo de dist/ buscando keys y el valor exacto de AI_API_KEY y SEARCH_API_KEY.
 */
/** Valores exactos de las variables secretas que no deben aparecer en el navegador. */
const SECRET_ENV = (env: Record<string, string>) => [
  env.AI_API_KEY,
  env.SEARCH_API_KEY,
  env.RESEND_API_KEY,
  env.SUPABASE_SECRET_KEY,
];

const secretGuard = (env: Record<string, string>): Plugin => {
  let outDir = 'dist';
  return {
    name: 'atlas-secret-guard',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
      for (const [name, value] of Object.entries(env)) {
        if (name.startsWith('VITE_') && findSecrets(value, SECRET_ENV(env)).length) {
          throw new Error(`[secretos] La variable ${name} contiene una key y llegaría al navegador. Quítala.`);
        }
      }
    },
    closeBundle() {
      const hits: string[] = [];
      const walk = (dir: string) => {
        for (const entry of readdirSync(dir, { withFileTypes: true })) {
          const full = path.join(dir, entry.name);
          if (entry.isDirectory()) walk(full);
          else if (!/\.(png|jpe?g|gif|webp|avif|ico|woff2?|ttf|pdf|zip|glb)$/i.test(entry.name)) {
            for (const kind of findSecrets(readFileSync(full, 'utf8'), SECRET_ENV(env))) {
              hits.push(`${path.relative(outDir, full)} → ${kind}`);
            }
          }
        }
      };
      walk(outDir);
      if (hits.length) {
        throw new Error(`[secretos] El build contiene keys y no se publica:\n  ${hits.join('\n  ')}`);
      }
    },
  };
};

/**
 * Completa %SITE_URL% en index.html (enlaces absolutos para la vista previa al compartir).
 * En Netlify se usa la variable URL que el build trae por defecto; en local queda vacía.
 */
const siteUrl = (fallback: string): Plugin => ({
  name: 'atlas-site-url',
  transformIndexHtml: (html) => html.split('%SITE_URL%').join((process.env.URL || fallback).replace(/\/$/, '')),
});

/**
 * En `npm run dev`, monta la misma función de Netlify (/api/chat) dentro del servidor de Vite, antes
 * del proxy /api hacia FastAPI. Así se prueba en local exactamente el código que corre en Netlify.
 * La key sale de .env.local y nunca llega al navegador.
 */
const iaDevFunction = (env: Record<string, string>): Plugin => ({
  name: 'atlas-ia-dev-function',
  apply: 'serve',
  configureServer(server) {
    const devEnv = { ...env, AI_ALLOW_LOCALHOST: '1' };
    type Limit = (k: string, n: number) => boolean;
    type Limiters = { allow: Limit; allowGlobal: Limit; allowUser?: Limit; allowSearch?: Limit; searchState?: { tavilyPausedUntil: number } };
    const limiters: Record<string, Limiters> = {};

    // Middleware directo (no devuelto) para que corra antes del proxy /api. /api/ats-ia es Esmeralda en el Filtro ATS.
    const mount = (path: '/api/chat' | '/api/ats-ia' | '/api/quimica-ia') => server.middlewares.use(path, async (req, res) => {
      try {
        const { handleChat } = await server.ssrLoadModule('/netlify/lib/ia/handler.ts');
        const route =
          path === '/api/ats-ia'
            ? (await server.ssrLoadModule('/netlify/lib/ia/ats.ts')).ATS_ROUTE
            : path === '/api/quimica-ia'
              ? (await server.ssrLoadModule('/netlify/lib/ia/quimica.ts')).QUIMICA_ROUTE
              : undefined;
        if (!limiters[path]) {
          const { createRateLimiter } = await server.ssrLoadModule('/netlify/lib/ia/rateLimit.ts');
          limiters[path] = path === '/api/ats-ia'
            ? { allow: createRateLimiter(3, 10 * 60_000), allowGlobal: createRateLimiter(20, 60_000) }
            : path === '/api/quimica-ia'
              ? { allow: createRateLimiter(5, 60_000), allowGlobal: createRateLimiter(30, 60_000) }
              // Igual que netlify/functions/chat.mts: mismos frenos (IP, cuenta y búsqueda).
              : (await server.ssrLoadModule('/netlify/lib/ia/chatLimits.ts')).createChatLimiters();
        }

        const chunks: Buffer[] = [];
        for await (const chunk of req) chunks.push(chunk as Buffer);
        const headers = new Headers();
        for (const [name, value] of Object.entries(req.headers)) {
          if (value !== undefined) headers.set(name, Array.isArray(value) ? value.join(', ') : value);
        }
        headers.set('x-forwarded-for', req.socket.remoteAddress ?? 'local');
        const method = req.method ?? 'GET';
        const request = new Request(`http://localhost${path}`, {
          method,
          headers,
          body: method === 'GET' || method === 'HEAD' ? undefined : Buffer.concat(chunks),
        });

        const response: Response = await handleChat(
          request,
          { env: devEnv, fetchImpl: fetch, ...limiters[path], now: Date.now },
          route,
        );
        res.statusCode = response.status;
        response.headers.forEach((value, name) => res.setHeader(name, value));
        if (!response.body) return res.end();
        const reader = response.body.getReader();
        // Si el visitante pulsa "Detener", se deja de leer al modelo.
        res.on('close', () => reader.cancel().catch(() => {}));
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          res.write(value);
        }
        res.end();
      } catch {
        if (!res.headersSent) res.statusCode = 500;
        res.end();
      }
    });
    mount('/api/chat');
    mount('/api/ats-ia');
    mount('/api/quimica-ia');
  },
});

/**
 * En `npm run dev`, monta la función de Netlify del formulario de contacto (/api/contact) dentro del
 * servidor de Vite, antes del proxy /api. Las claves (Resend, Supabase) salen de .env.local.
 */
const contactDevFunction = (env: Record<string, string>): Plugin => ({
  name: 'atlas-contact-dev-function',
  apply: 'serve',
  configureServer(server) {
    let allow: ((k: string, n: number) => boolean) | undefined;
    let allowGlobal: ((k: string, n: number) => boolean) | undefined;
    server.middlewares.use('/api/contact', async (req, res) => {
      try {
        const { handleContact } = await server.ssrLoadModule('/netlify/lib/contact/handler.ts');
        if (!allow || !allowGlobal) {
          const { createRateLimiter } = await server.ssrLoadModule('/netlify/lib/ia/rateLimit.ts');
          allow = createRateLimiter(3, 10 * 60_000);
          allowGlobal = createRateLimiter(30, 10 * 60_000);
        }
        const chunks: Buffer[] = [];
        for await (const chunk of req) chunks.push(chunk as Buffer);
        const headers = new Headers();
        for (const [name, value] of Object.entries(req.headers)) {
          if (value !== undefined) headers.set(name, Array.isArray(value) ? value.join(', ') : value);
        }
        headers.set('x-forwarded-for', req.socket.remoteAddress ?? 'local');
        const method = req.method ?? 'GET';
        const request = new Request('http://localhost/api/contact', {
          method,
          headers,
          body: method === 'GET' || method === 'HEAD' ? undefined : Buffer.concat(chunks),
        });
        const response: Response = await handleContact(request, {
          env: { ...env, AI_ALLOW_LOCALHOST: '1' },
          fetchImpl: fetch,
          allow,
          allowGlobal,
          now: Date.now,
        });
        res.statusCode = response.status;
        response.headers.forEach((value, name) => res.setHeader(name, value));
        res.end(Buffer.from(await response.arrayBuffer()));
      } catch {
        if (!res.headersSent) res.statusCode = 500;
        res.end();
      }
    });
  },
});

/** Correo para reportes de seguridad y política publicada (SECURITY.md del repositorio). */
const SECURITY_CONTACT = 'atlastechcol@gmail.com';
const SECURITY_POLICY_URL = 'https://github.com/ThiagoVelez/Atlas.Tech.Col/blob/main/SECURITY.md';

/**
 * Genera robots.txt, sitemap.xml, .well-known/security.txt y _redirects (Netlify) al compilar. El sitemap necesita la URL pública del sitio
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

    // security.txt (RFC 9116): a quién reportar una vulnerabilidad. Caduca un año después de cada publicación.
    const expires = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().replace(/\.\d{3}Z$/, 'Z');
    const securityTxt = [
      `Contact: mailto:${SECURITY_CONTACT}`,
      `Expires: ${expires}`,
      'Preferred-Languages: es, en',
      ...(base ? [`Canonical: ${base}/.well-known/security.txt`] : []),
      `Policy: ${SECURITY_POLICY_URL}`,
    ];
    this.emitFile({ type: 'asset', fileName: '.well-known/security.txt', source: securityTxt.join('\n') + '\n' });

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
 * de Cloudflare). Las tipografías se sirven desde el propio sitio (@fontsource), sin Google Fonts.
 * Cada origen externo está justificado:
 * - static.cloudflareinsights.com / cloudflareinsights.com: medición de visitas (si está activa).
 * - raw.githack.com → raw.githubusercontent.com (redirige): iluminación (HDR) del laboratorio
 *   de química 3D (@react-three/drei). Solo descarga datos; no permite ejecutar scripts.
 */
const buildCsp = (supabaseOrigin: string) => [
  "default-src 'self'",
  "script-src 'self' https://static.cloudflareinsights.com",
  // Atributos onclick="..." y similares: nunca (React no los usa).
  "script-src-attr 'none'",
  // 'unsafe-inline' solo para estilos: React y three.js escriben atributos style. No permite ejecutar código.
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "img-src 'self' data: blob:",
  `connect-src 'self'${supabaseOrigin ? ` ${supabaseOrigin}` : ''} https://cloudflareinsights.com https://raw.githack.com https://raw.githubusercontent.com https://api.github.com`,
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "media-src 'self'",
  // El sitio no incrusta páginas de otros (iframes) ni plugins.
  "frame-src 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  // Los formularios solo se envían al propio sitio.
  "form-action 'self'",
  "frame-ancestors 'none'",
  // Cualquier recurso pedido por http:// se pide por https://.
  'upgrade-insecure-requests',
].join('; ');

/** Origen (https) de Supabase, de VITE_SUPABASE_URL: la única conexión a Supabase que la CSP deja pasar. */
const supabaseOrigin = (value: string | undefined) => {
  try {
    const url = new URL(value ?? '');
    return url.protocol === 'https:' ? url.origin : '';
  } catch {
    return '';
  }
};

/** Cabeceras de seguridad para todas las páginas (Netlify y `npm run preview`). */
const securityHeaders = (supabaseUrl: string | undefined): Record<string, string> => ({
  'Content-Security-Policy': buildCsp(supabaseOrigin(supabaseUrl)),
  // Evita que otro sitio muestre esta página dentro de un iframe (clickjacking).
  'X-Frame-Options': 'DENY',
  // El navegador no adivina el tipo de archivo: un archivo se interpreta solo como lo que es.
  'X-Content-Type-Options': 'nosniff',
  // Al salir hacia otro sitio solo se comparte el dominio, no la ruta completa.
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  // El sitio no usa cámara, micrófono, ubicación, pagos ni sensores: se bloquean. La pantalla
  // completa queda solo para el propio sitio (visores 3D).
  'Permissions-Policy': [
    'accelerometer=()',
    'browsing-topics=()',
    'camera=()',
    'display-capture=()',
    'fullscreen=(self)',
    'geolocation=()',
    'gyroscope=()',
    'hid=()',
    'magnetometer=()',
    'microphone=()',
    'midi=()',
    'payment=()',
    'publickey-credentials-get=()',
    'serial=()',
    'usb=()',
    'xr-spatial-tracking=()',
  ].join(', '),
  // Las ventanas abiertas desde otro sitio no pueden controlar esta pestaña.
  'Cross-Origin-Opener-Policy': 'same-origin',
  // La página corre aislada en su propio proceso del navegador.
  'Origin-Agent-Cluster': '?1',
  // Flash/PDF antiguos no pueden leer datos del sitio.
  'X-Permitted-Cross-Domain-Policies': 'none',
  // El filtro XSS antiguo de los navegadores causaba fallos; la protección real es la CSP.
  'X-XSS-Protection': '0',
});

/** Genera dist/_headers para Netlify a partir de securityHeaders() (una sola fuente). */
const netlifyHeaders = (headers: Record<string, string>): Plugin => ({
  name: 'atlas-netlify-headers',
  apply: 'build',
  generateBundle() {
    const lines = ['/*'];
    for (const [name, value] of Object.entries(headers)) lines.push(`  ${name}: ${value}`);
    // Solo HTTPS durante un año (en local no aplica: por eso no va en la vista previa).
    lines.push('  Strict-Transport-Security: max-age=31536000; includeSubDomains');
    // Los archivos de Vite llevan hash en el nombre: se pueden guardar en caché mucho tiempo.
    // Otros sitios no pueden cargar el código del sitio (scripts y estilos) desde sus páginas.
    // No va en /* porque bloquearía la imagen de vista previa (ver abajo), y Netlify suma, no
    // reemplaza, una misma cabecera definida en dos reglas.
    lines.push('', '/assets/*', '  Cache-Control: public, max-age=31536000, immutable', '  Cross-Origin-Resource-Policy: same-origin');
    // La imagen de vista previa (og:image) la muestran WhatsApp Web, Facebook, LinkedIn, etc. desde sus
    // propios dominios: se permite de forma explícita. Es pública y no contiene datos.
    lines.push('', '/og-atlas.png', '  Cross-Origin-Resource-Policy: cross-origin', '  Cache-Control: public, max-age=86400');
    lines.push('', '/.well-known/security.txt', '  Content-Type: text/plain; charset=utf-8');
    // Netlify entrega .webmanifest como binario; los navegadores esperan este tipo.
    lines.push('', '/site.webmanifest', '  Content-Type: application/manifest+json; charset=utf-8');
    this.emitFile({ type: 'asset', fileName: '_headers', source: lines.join('\n') + '\n' });
  },
});

/**
 * Cuenta las apps de CoffeeWorks leyendo su Cargo.toml en GitHub al compilar, para que el HTML
 * publicado ya traiga el número correcto. Si GitHub no responde, el sitio usa el último valor conocido.
 */
const readCoffeeWorksApps = async (): Promise<number | null> => {
  try {
    const response = await fetch(COFFEEWORKS_CARGO_URL, { signal: AbortSignal.timeout(10_000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const count = countCoffeeWorksApps(await response.text());
    console.log(`[estadisticas] CoffeeWorks tiene ${count ?? '?'} apps (leído de GitHub).`);
    return count;
  } catch (error) {
    console.warn(`[estadisticas] No se pudo leer CoffeeWorks en GitHub (${(error as Error).message}); se usa el último valor conocido.`);
    return null;
  }
};

/** Lee el último Release de una app al compilar, para que /descargas ya traiga la versión correcta. */
const readAppRelease = async (app: DesktopApp): Promise<ReleaseInfo | null> => {
  try {
    const headers: Record<string, string> = { Accept: 'application/vnd.github+json', 'User-Agent': 'atlas-tech-col-build' };
    // Opcional: con GITHUB_TOKEN en Netlify, GitHub permite muchas más consultas por hora.
    if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
    let response = await fetch(releasesApiUrl(app.repo), { headers, signal: AbortSignal.timeout(10_000) });
    // Un token vencido o sin permiso no debe impedir la consulta pública: se repite sin él.
    if (response.status === 401 && headers.Authorization) {
      delete headers.Authorization;
      response = await fetch(releasesApiUrl(app.repo), { headers, signal: AbortSignal.timeout(10_000) });
    }
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const release = parseLatestRelease(await response.json(), appSystems(app));
    console.log(`[descargas] Último Release de ${app.name}: ${release ? `v${release.version}` : 'ninguno con instaladores'}.`);
    return release;
  } catch (error) {
    console.warn(`[descargas] No se pudo leer el Release de ${app.name} (${(error as Error).message}); se usan los datos de content/descargas.ts.`);
    return null;
  }
};

export default defineConfig(async ({ mode }) => {
    const env = loadEnv(mode, '.', '');
    const headers = securityHeaders(env.VITE_SUPABASE_URL);
    const [coffeeWorksApps, appReleases] = await Promise.all([
      readCoffeeWorksApps(),
      Promise.all(BASE_APPS.map(async (app) => [app.id, await readAppRelease(app)] as const)),
    ]);
    return {
      define: {
        __COFFEEWORKS_APPS__: JSON.stringify(coffeeWorksApps ?? 0),
        __APP_RELEASES__: JSON.stringify(Object.fromEntries(appReleases)),
      },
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
        headers,
      },
      plugins: [
        react(),
        iaDevFunction(env),
        contactDevFunction(env),
        secretGuard(env),
        siteUrl(env.SITE_URL || ''),
        seoFiles(env.SITE_URL || ''),
        netlifyHeaders(headers),
        analytics(process.env.CF_ANALYTICS_TOKEN || env.CF_ANALYTICS_TOKEN || ''),
      ],
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});

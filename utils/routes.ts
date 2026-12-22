import { SERVICES } from '../content/servicios';
import { POSTS } from '../content/blog';

/**
 * Páginas del sitio. Lista única que usan el enrutador del navegador, el sitemap.xml y el
 * archivo _redirects de Netlify que se generan al compilar (las demás rutas responden 404).
 * Las páginas de servicio y del blog salen de content/servicios.ts y content/blog.ts.
 */
export const STATIC_ROUTES = ['/', '/servicios', '/negocio-en-linea', '/que-hacemos', '/nosotros', '/contacto', '/blog', '/noticias', '/academia', '/aplicacion-web', '/ia', '/cuenta', '/perfil', '/descargas', '/privacidad'] as const;

/** Rutas que existen pero aún no deben aparecer en Google (sin contenido todavía). */
export const NOINDEX_ROUTES: readonly string[] = ['/ia', '/cuenta', '/perfil', '/academia'];

export const INTERNAL_ROUTES: readonly string[] = [
  ...STATIC_ROUTES,
  ...SERVICES.map((s) => `/servicios/${s.slug}`),
  ...POSTS.map((p) => `/blog/${p.slug}`),
];

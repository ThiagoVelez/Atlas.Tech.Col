/**
 * Páginas del sitio. Lista única que usan el enrutador del navegador, el sitemap.xml
 * que se genera al compilar y las reglas de Netlify (las demás rutas responden 404).
 */
export const INTERNAL_ROUTES = ['/', '/servicios', '/que-hacemos', '/nosotros', '/contacto'] as const;

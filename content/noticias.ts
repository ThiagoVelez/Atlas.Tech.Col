/**
 * Noticias de /noticias. Para publicar una, agrégala arriba de la lista.
 *
 * Programación (hora de Colombia, UTC-5, escrita con "-05:00"):
 * - publishAt: desde cuándo se muestra. Sin él, se muestra desde que se publica el sitio.
 * - expiresAt: desde cuándo deja de mostrarse. Sin él, no se quita nunca.
 * El navegador revisa la hora al abrir la página y mientras está abierta, así que una noticia
 * aparece o se quita sola, sin volver a publicar el sitio.
 */

export type NewsCategory = 'Celebración' | 'Lanzamiento' | 'Proyecto' | 'Evento';

export type NewsItem = {
  id: string;
  category: NewsCategory;
  /** Fecha que se muestra en la tarjeta. */
  date: string;
  title: string;
  summary: string;
  /** Diseño especial de la tarjeta; sin él se usa la tarjeta normal. */
  theme?: 'navidad';
  publishAt?: string;
  expiresAt?: string;
};

export const NEWS: NewsItem[] = [
  {
    id: 'feliz-navidad-2026',
    category: 'Celebración',
    date: 'Diciembre de 2026',
    title: '¡Feliz Navidad y feliz Año Nuevo!',
    summary:
      'Gracias por confiar en nosotros este 2026. Les deseamos a ustedes y a sus familias una Navidad llena de paz y alegría, y un 2027 lleno de nuevos proyectos, tecnología e innovación. ¡Seguimos construyendo juntos el futuro digital de Colombia!',
    theme: 'navidad',
    // Se quita sola al empezar el 1 de enero de 2027, hora de Colombia.
    expiresAt: '2027-01-01T00:00:00-05:00',
  },
];

const time = (iso?: string) => (iso ? Date.parse(iso) : NaN);

/** ¿Se debe mostrar la noticia en este momento? */
export const isNewsVisible = (item: NewsItem, now: number) => {
  const from = time(item.publishAt);
  const until = time(item.expiresAt);
  return (Number.isNaN(from) || now >= from) && (Number.isNaN(until) || now < until);
};

/** Próximo momento (después de now) en que alguna noticia aparece o se quita; null si no hay. */
export const nextNewsChange = (items: NewsItem[], now: number): number | null => {
  const times = items
    .flatMap((item) => [time(item.publishAt), time(item.expiresAt)])
    .filter((t) => !Number.isNaN(t) && t > now);
  return times.length ? Math.min(...times) : null;
};

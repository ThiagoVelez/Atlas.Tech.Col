/**
 * Noticias de /noticias. Para publicar una, agrégala arriba de la lista.
 *
 * Programación (hora de Colombia, UTC-5, escrita con "-05:00"):
 * - publishedAt: fecha de publicación. La noticia se muestra desde ese momento (si es una fecha
 *   futura, aparece sola ese día) y es la fecha que se ve en la tarjeta.
 * - Vigencia: cada noticia se quita sola NEWS_LIFETIME_DAYS días (15) después de publicada.
 * - expiresAt (opcional): fecha exacta para quitarla, en vez de los 15 días.
 * El navegador revisa la hora al abrir la página y mientras está abierta, así que una noticia
 * aparece o se quita sola, sin volver a publicar el sitio.
 *
 * Ejemplo de una noticia normal (sin contador, se quita a los 15 días):
 *   {
 *     id: 'buscamos-personal',
 *     category: 'Empleo',
 *     publishedAt: '2027-01-10T08:00:00-05:00',
 *     title: 'Buscamos personal',
 *     summary: 'Texto de la noticia…',
 *   },
 */

export type NewsCategory = 'Celebración' | 'Lanzamiento' | 'Proyecto' | 'Evento' | 'Empleo';

/** Días que dura una noticia publicada, si no tiene expiresAt. */
export const NEWS_LIFETIME_DAYS = 15;

export type NewsItem = {
  id: string;
  category: NewsCategory;
  /** Fecha y hora de publicación (hora de Colombia). */
  publishedAt: string;
  title: string;
  summary: string;
  /** Diseño especial de la tarjeta (la de Navidad trae contador); sin él, tarjeta normal. */
  theme?: 'navidad';
  /** Fecha exacta para quitarla; sin ella se quita NEWS_LIFETIME_DAYS días después de publicada. */
  expiresAt?: string;
};

export const NEWS: NewsItem[] = [
  {
    id: 'feliz-navidad-2026',
    category: 'Celebración',
    publishedAt: '2026-12-08T00:00:00-05:00',
    title: '¡Feliz Navidad y feliz Año Nuevo!',
    summary:
      'Gracias por confiar en nosotros este 2026. Les deseamos a ustedes y a sus familias una Navidad llena de paz y alegría, y un 2027 lleno de nuevos proyectos, tecnología e innovación. ¡Seguimos construyendo juntos el futuro digital de Colombia!',
    theme: 'navidad',
    // Se quita sola al empezar el 1 de enero de 2027, hora de Colombia.
    expiresAt: '2027-01-01T00:00:00-05:00',
  },
];

const DAY_MS = 24 * 60 * 60 * 1000;

/** Momento en que la noticia deja de mostrarse. */
export const newsExpiry = (item: NewsItem) =>
  item.expiresAt ? Date.parse(item.expiresAt) : Date.parse(item.publishedAt) + NEWS_LIFETIME_DAYS * DAY_MS;

/** ¿Se debe mostrar la noticia en este momento? */
export const isNewsVisible = (item: NewsItem, now: number) =>
  now >= Date.parse(item.publishedAt) && now < newsExpiry(item);

/** Fecha de publicación en español de Colombia, por ejemplo "9 de diciembre de 2026". */
export const formatNewsDate = (item: NewsItem) =>
  new Date(item.publishedAt).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Bogota' });

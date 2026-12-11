/** Búsqueda y validación de íconos sin cargar sus trazos (lo usa también el servidor de Esmeralda). */
import { ICON_CATALOG, ICON_PART_COLORS, type IconInfo } from './iconCatalog';
import type { NeonColorId } from './types';

const BY_ID = new Map(ICON_CATALOG.map((i) => [i.id, i]));

export const isIconId = (value: unknown): value is string => typeof value === 'string' && BY_ID.has(value);

export const iconLabel = (id: string): string => BY_ID.get(id)?.label ?? id;

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const INDEX = ICON_CATALOG.map((i, order) => ({
  info: i,
  order,
  label: plain(i.label),
  // Palabras en español (vale el comienzo: "pelu" encuentra peluquería) y el id en inglés (palabra completa).
  words: ` ${plain(`${i.label} ${i.keywords}`)} `,
  en: ` ${i.id.replace(/-/g, ' ')} `,
  // Las variantes tachadas ("-off") son útiles pocas veces: van al final.
  variant: /-off$/.test(i.id),
}));

/** La palabra y sus formas sin plural (comidas -> comida, panes -> pan). */
const forms = (t: string) => [t, ...(t.length > 3 && t.endsWith('s') ? [t.slice(0, -1)] : []), ...(t.length > 4 && t.endsWith('es') ? [t.slice(0, -2)] : [])];

/**
 * Íconos que coinciden con todas las palabras buscadas (en español, también en plural, o en inglés).
 * Primero los elegidos a mano, luego los que se llaman así y al final las variantes tachadas.
 */
export const searchIcons = (query: string): IconInfo[] => {
  const q = plain(query);
  if (!q) return INDEX.filter((e) => !e.variant).map((e) => e.info).concat(INDEX.filter((e) => e.variant).map((e) => e.info));
  const terms = q.split(/\s+/).map(forms);
  const hit = (e: (typeof INDEX)[number], f: string) => e.words.includes(` ${f}`) || e.en.includes(` ${f} `);
  return INDEX.filter((e) => terms.every((fs) => fs.some((f) => hit(e, f))))
    .map((e) => {
      const named = terms.every((fs) => fs.some((f) => e.label.includes(f)));
      const exact = terms.every((fs) => fs.some((f) => e.words.includes(` ${f} `)));
      const rank = (e.info.top ? 0 : 4) + (e.variant ? 8 : 0) + (named ? 0 : 2) + (exact ? 0 : 1);
      return { e, rank };
    })
    .sort((a, b) => a.rank - b.rank || a.e.order - b.e.order)
    .map((x) => x.e.info);
};

/**
 * Colores con los que entra un ícono: los íconos propios traen un color por parte (pan amarillo,
 * lechuga verde, carne roja); los demás, el color elegido.
 */
export const iconStartColors = (id: string, fallback: NeonColorId): { color: NeonColorId; partColors?: NeonColorId[] } => {
  const parts = ICON_PART_COLORS[id];
  return parts?.length ? { color: parts[0], partColors: [...parts] } : { color: fallback };
};

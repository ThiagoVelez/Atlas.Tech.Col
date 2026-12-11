/** Búsqueda y validación de íconos sin cargar sus trazos (lo usa también el servidor de Esmeralda). */
import { ICON_CATALOG, ICON_PART_COLORS, type IconInfo } from './iconCatalog';
import type { NeonColorId } from './types';

const BY_ID = new Map(ICON_CATALOG.map((i) => [i.id, i]));

export const isIconId = (value: unknown): value is string => typeof value === 'string' && BY_ID.has(value);

export const iconLabel = (id: string): string => BY_ID.get(id)?.label ?? id;

const plain = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const INDEX = ICON_CATALOG.map((i) => ({ info: i, label: plain(i.label), words: plain(`${i.label} ${i.keywords} ${i.id.replace(/-/g, ' ')}`) }));

/** Íconos que coinciden con todas las palabras buscadas; primero los que empiezan por la búsqueda. */
export const searchIcons = (query: string): IconInfo[] => {
  const q = plain(query);
  if (!q) return [...ICON_CATALOG];
  const terms = q.split(/\s+/);
  return INDEX.filter((e) => terms.every((t) => e.words.includes(t)))
    .map((e) => ({ e, rank: e.label.startsWith(q) ? 0 : e.label.includes(q) ? 1 : 2 }))
    .sort((a, b) => a.rank - b.rank)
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

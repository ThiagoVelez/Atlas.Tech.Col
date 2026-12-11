/**
 * Paredes de Neón Studio 3D: fotos reales de Wikimedia Commons y ambientCG (ver scripts/neon-fondos.json
 * y scripts/neon-fondos.mjs) y los datos de luz que usa la simulación.
 * - widthCm: ancho real aproximado que cubre la foto (la escala del cartel sobre la pared).
 * - reflect (0–1): cuánto se tiñe la pared con la luz del neón de noche.
 * - gloss (0–1): qué tan definido es ese reflejo (superficies lisas o brillantes).
 */
import type { NeonDesign } from './types';
import { AMBIENTCG_WALLS } from './wallCatalog';

export type Wall = {
  id: string;
  label: string;
  src: string;
  thumb: string;
  widthCm: number;
  reflect: number;
  gloss: number;
  /** Palabras para buscarla: material, color que se ve ("blanco", "rojo") y estilo. */
  keywords: string;
  credit: { author: string; source: string; url: string; license: string };
};

type Source = { name: string; url: string };
const commons = (file: string): Source => ({ name: 'Wikimedia Commons', url: `https://commons.wikimedia.org/wiki/File:${file}` });
const ambientCG = (asset: string): Source => ({ name: 'ambientCG', url: `https://ambientcg.com/view?id=${asset}` });

const wall = (
  id: string,
  label: string,
  widthCm: number,
  reflect: number,
  gloss: number,
  author: string,
  license: string,
  source: Source,
  keywords: string,
): Wall => ({
  id,
  label,
  src: `/neon/paredes/${id}.webp`,
  thumb: `/neon/paredes/${id}-thumb.webp`,
  widthCm,
  reflect,
  gloss,
  keywords,
  credit: { author, source: source.name, url: source.url, license },
});

/** Las nueve de siempre, elegidas a mano: salen primero. */
const FEATURED: readonly Wall[] = [
  wall('ladrillo', 'Ladrillo a la vista', 110, 0.35, 0.15, 'Marek Ślusarczyk (Tupungato)', 'CC BY 3.0',
    commons('087_Red_brick_wall_background,_brick_wall_texture_free_photo_with_attribution.jpg'), 'ladrillo ladrillos rojo naranja terracota muro'),
  wall('muro-verde', 'Muro verde', 300, 0.2, 0.1, 'Acabashi', 'CC BY-SA 4.0', commons('Capel_Manor_College_Gardens_Vertical_wall_garden_02.jpg'),
    'verde plantas jardin vertical hojas naturaleza'),
  wall('blanca', 'Pared blanca', 220, 0.5, 0.25, 'shakko', 'CC BY-SA 3.0', commons('White_wall_(Savvino-Storozhevsky_Monastery).jpg'),
    'blanco blanca lisa claro estuco pintura'),
  wall('negra', 'Pared negra', 260, 0.15, 0.6, 'Acabashi', 'CC BY-SA 4.0', commons('Lowfield_Heath_Windmill_black_wall_skirt_Charlwood_Surrey_England.jpg'),
    'negro negra oscuro madera listones'),
  wall('madera', 'Madera', 200, 0.45, 0.3, 'Daniel Case', 'CC BY-SA 3.0', commons('Stained_wooden_clapboard_siding.jpg'), 'madera cafe marron listones tablas'),
  wall('concreto', 'Concreto a la vista', 160, 0.55, 0.15, 'Sisters.seamless', 'CC0',
    commons('Grey_speckled_rough_moderately_worn_grubby_seamless_concrete_building_wall_texture.jpg'), 'concreto cemento gris industrial'),
  wall('estuco', 'Estuco', 200, 0.75, 0.1, 'ambientCG', 'CC0', ambientCG('Plaster003'), 'estuco blanco claro yeso panete'),
  wall('baldosa', 'Baldosa decorativa', 100, 0.6, 0.7, 'ambientCG', 'CC0', ambientCG('Tiles100'), 'baldosa azulejo ceramica decorativa colores enchape'),
  wall('fachada-color', 'Fachada pintada', 200, 0.65, 0.2, 'ambientCG', 'CC0', ambientCG('PaintedPlaster004'), 'fachada pintada estuco pintura color'),
];

/** Texturas CC0 de ambientCG (scripts/neon-paredes.py): ladrillo, baldosa, madera, estuco, mármol, piedra... */
const LIBRARY: readonly Wall[] = AMBIENTCG_WALLS
  ? AMBIENTCG_WALLS.split('\n').map((line) => {
      const [id, label, width, reflect, gloss, keywords, asset] = line.split('|');
      return {
        id,
        label,
        src: `/neon/paredes/acg/${id}.webp`,
        thumb: `/neon/paredes/acg/${id}-thumb.webp`,
        widthCm: Number(width),
        reflect: Number(reflect),
        gloss: Number(gloss),
        keywords,
        credit: { author: 'ambientCG', source: 'ambientCG', url: `https://ambientcg.com/view?id=${asset}`, license: 'CC0' },
      };
    })
  : [];

export const FEATURED_WALL_COUNT = FEATURED.length;
export const WALLS: readonly Wall[] = [...FEATURED, ...LIBRARY];

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const WALL_INDEX = WALLS.map((w, order) => ({ wall: w, order, label: ` ${plain(w.label)} `, words: ` ${plain(`${w.label} ${w.keywords}`)} ` }));
const forms = (t: string) => [t, ...(t.length > 3 && t.endsWith('s') ? [t.slice(0, -1)] : []), ...(t.length > 4 && t.endsWith('es') ? [t.slice(0, -2)] : [])];

/**
 * Paredes que coinciden con todas las palabras (material, color o estilo; también en plural o femenino:
 * "blanca" encuentra "blanco"). Primero las nueve de siempre y las que lo dicen en el nombre.
 */
export const searchWalls = (query: string): Wall[] => {
  const q = plain(query);
  if (!q) return [...WALLS];
  const terms = q.split(/\s+/).map((t) => {
    const f = forms(t);
    // Femenino a masculino para los colores: blanca -> blanc(o), negra -> negr(o), roja -> roj(o).
    return t.length > 3 && t.endsWith('a') ? [...f, t.slice(0, -1)] : f;
  });
  return WALL_INDEX.filter((e) => terms.every((fs) => fs.some((f) => e.words.includes(` ${f}`))))
    .map((e) => ({ e, rank: (e.order < FEATURED.length ? 0 : 2) + (terms.every((fs) => fs.some((f) => e.label.includes(` ${f}`))) ? 0 : 1) }))
    .sort((a, b) => a.rank - b.rank || a.e.order - b.e.order)
    .map((x) => x.e.wall);
};

export const wallById = (id: string): Wall => WALLS.find((w) => w.id === id) ?? WALLS[0];

/** Pared con la foto que subió el cliente. */
export const CUSTOM_WALL_ID = 'propia';
export const DEFAULT_CUSTOM_WALL_CM = 200;
export const MIN_CUSTOM_WALL_CM = 50;
export const MAX_CUSTOM_WALL_CM = 1000;

export const clampWallWidth = (cm: number): number =>
  Number.isFinite(cm) ? Math.min(MAX_CUSTOM_WALL_CM, Math.max(MIN_CUSTOM_WALL_CM, Math.round(cm))) : DEFAULT_CUSTOM_WALL_CM;

/** La pared del diseño: la foto del cliente si la eligió, o una del catálogo. */
export const designWall = (design: Pick<NeonDesign, 'wallId' | 'wallPhoto' | 'wallPhotoWidthCm'>): Wall => {
  if (design.wallId === CUSTOM_WALL_ID && design.wallPhoto) {
    return {
      id: CUSTOM_WALL_ID,
      label: 'Pared del cliente (foto)',
      src: design.wallPhoto,
      thumb: design.wallPhoto,
      widthCm: clampWallWidth(design.wallPhotoWidthCm ?? DEFAULT_CUSTOM_WALL_CM),
      reflect: 0.5,
      gloss: 0.2,
      keywords: '',
      credit: { author: 'Cliente', source: 'Foto propia', url: '', license: 'Propia' },
    };
  }
  return wallById(design.wallId);
};

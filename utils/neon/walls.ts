/**
 * Paredes de Neón Studio 3D: fotos reales de Wikimedia Commons y ambientCG (ver scripts/neon-fondos.json
 * y scripts/neon-fondos.mjs) y los datos de luz que usa la simulación.
 * - widthCm: ancho real aproximado que cubre la foto (la escala del cartel sobre la pared).
 * - reflect (0–1): cuánto se tiñe la pared con la luz del neón de noche.
 * - gloss (0–1): qué tan definido es ese reflejo (superficies lisas o brillantes).
 */
import type { NeonDesign } from './types';

export type Wall = {
  id: string;
  label: string;
  src: string;
  thumb: string;
  widthCm: number;
  reflect: number;
  gloss: number;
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
): Wall => ({
  id,
  label,
  src: `/neon/paredes/${id}.webp`,
  thumb: `/neon/paredes/${id}-thumb.webp`,
  widthCm,
  reflect,
  gloss,
  credit: { author, source: source.name, url: source.url, license },
});

export const WALLS: readonly Wall[] = [
  wall('ladrillo', 'Ladrillo a la vista', 110, 0.35, 0.15, 'Marek Ślusarczyk (Tupungato)', 'CC BY 3.0',
    commons('087_Red_brick_wall_background,_brick_wall_texture_free_photo_with_attribution.jpg')),
  wall('muro-verde', 'Muro verde', 300, 0.2, 0.1, 'Acabashi', 'CC BY-SA 4.0', commons('Capel_Manor_College_Gardens_Vertical_wall_garden_02.jpg')),
  wall('blanca', 'Pared blanca', 220, 0.5, 0.25, 'shakko', 'CC BY-SA 3.0', commons('White_wall_(Savvino-Storozhevsky_Monastery).jpg')),
  wall('negra', 'Pared negra', 260, 0.15, 0.6, 'Acabashi', 'CC BY-SA 4.0', commons('Lowfield_Heath_Windmill_black_wall_skirt_Charlwood_Surrey_England.jpg')),
  wall('madera', 'Madera', 200, 0.45, 0.3, 'Daniel Case', 'CC BY-SA 3.0', commons('Stained_wooden_clapboard_siding.jpg')),
  wall('concreto', 'Concreto a la vista', 160, 0.55, 0.15, 'Sisters.seamless', 'CC0',
    commons('Grey_speckled_rough_moderately_worn_grubby_seamless_concrete_building_wall_texture.jpg')),
  wall('estuco', 'Estuco', 200, 0.75, 0.1, 'ambientCG', 'CC0', ambientCG('Plaster003')),
  wall('baldosa', 'Baldosa decorativa', 100, 0.6, 0.7, 'ambientCG', 'CC0', ambientCG('Tiles100')),
  wall('fachada-color', 'Fachada pintada', 200, 0.65, 0.2, 'ambientCG', 'CC0', ambientCG('PaintedPlaster004')),
];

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
      credit: { author: 'Cliente', source: 'Foto propia', url: '', license: 'Propia' },
    };
  }
  return wallById(design.wallId);
};

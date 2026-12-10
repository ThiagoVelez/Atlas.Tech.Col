/**
 * Paredes del Simulador de Neón Flex: fotos reales de Wikimedia Commons (ver scripts/neon-fondos.json
 * y scripts/neon-fondos.mjs) y los datos de luz que usa la simulación.
 * - widthCm: ancho real aproximado que cubre la foto (la escala del cartel sobre la pared).
 * - reflect (0–1): cuánto se tiñe la pared con la luz del neón de noche.
 * - gloss (0–1): qué tan definido es ese reflejo (superficies lisas o brillantes).
 */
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

const wall = (
  id: string,
  label: string,
  widthCm: number,
  reflect: number,
  gloss: number,
  author: string,
  license: string,
  file: string,
): Wall => ({
  id,
  label,
  src: `/neon/paredes/${id}.webp`,
  thumb: `/neon/paredes/${id}-thumb.webp`,
  widthCm,
  reflect,
  gloss,
  credit: { author, source: 'Wikimedia Commons', url: `https://commons.wikimedia.org/wiki/File:${file}`, license },
});

export const WALLS: readonly Wall[] = [
  wall('ladrillo', 'Ladrillo a la vista', 110, 0.35, 0.15, 'Marek Ślusarczyk (Tupungato)', 'CC BY 3.0',
    '087_Red_brick_wall_background,_brick_wall_texture_free_photo_with_attribution.jpg'),
  wall('muro-verde', 'Muro verde', 300, 0.2, 0.1, 'Acabashi', 'CC BY-SA 4.0', 'Capel_Manor_College_Gardens_Vertical_wall_garden_02.jpg'),
  wall('blanca', 'Pared blanca', 220, 0.9, 0.25, 'shakko', 'CC BY-SA 3.0', 'White_wall_(Savvino-Storozhevsky_Monastery).jpg'),
  wall('negra', 'Pared negra', 260, 0.15, 0.6, 'Acabashi', 'CC BY-SA 4.0', 'Lowfield_Heath_Windmill_black_wall_skirt_Charlwood_Surrey_England.jpg'),
  wall('madera', 'Madera', 200, 0.45, 0.3, 'Daniel Case', 'CC BY-SA 3.0', 'Stained_wooden_clapboard_siding.jpg'),
  wall('concreto', 'Concreto a la vista', 160, 0.55, 0.15, 'Sisters.seamless', 'CC0',
    'Grey_speckled_rough_moderately_worn_grubby_seamless_concrete_building_wall_texture.jpg'),
  // Pendientes: Wikimedia limitó la descarga de sus fotos. Se activan al quitar el comentario
  // y correr `npm run neon:fondos` (y volver a poner sus ids en tests/neon/walls.test.ts).
  //   wall('estuco', 'Estuco', 120, 0.75, 0.1, 'Manuelito2021consupadre', 'CC BY-SA 4.0', 'Popcorn_Ceiling_Closeup_from_the_1980s.jpg'),
  //   wall('baldosa', 'Baldosa decorativa', 130, 0.6, 0.7, 'Houss 2020', 'CC0', 'Ceramic_tiles_01.jpg'),
  //   wall('fachada-color', 'Fachada pintada', 160, 0.65, 0.2, 'Ildar Sagdejev (Specious)', 'CC BY-SA 4.0', '2011-02-11_Stucco_paint_texture.jpg'),
];

export const wallById = (id: string): Wall => WALLS.find((w) => w.id === id) ?? WALLS[0];

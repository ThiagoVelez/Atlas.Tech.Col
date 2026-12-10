/**
 * Medidas físicas y geometría de la vista 3D (sin Three.js, para poder probarla).
 * Unidades de la escena: metros. La pared es el plano z = 0; el cartel la mira de frente (+z).
 */
import { designPaths, pathLength } from '../../../utils/neon/geometry';
import type { NeonColorId, NeonDesign } from '../../../utils/neon/types';

/** Neón flex de 1 cm de ancho. */
export const TUBE_RADIUS_M = 0.005;
/** Separación del acrílico a la pared. */
export const ACRYLIC_GAP_M = 0.03;
export const ACRYLIC_THICKNESS_M = 0.005;
/** Centro del tubo: apoyado sobre la cara del acrílico. */
export const TUBE_Z_M = ACRYLIC_GAP_M + ACRYLIC_THICKNESS_M + TUBE_RADIUS_M;

const MIN_LENGTH_CM = 0.5;

export type TubeSpec = { color: NeonColorId; points3: [number, number, number][]; segments: number };

/** Caminos del diseño como líneas 3D centradas en el tablero (y hacia arriba). */
export const buildTubeSpecs = (design: NeonDesign): TubeSpec[] => {
  const cx = design.widthCm / 2;
  const cy = design.heightCm / 2;
  return designPaths(design)
    .map(({ color, points }) => ({ color, points, length: pathLength(points) }))
    .filter((p) => p.length >= MIN_LENGTH_CM)
    .map(({ color, points, length }) => ({
      color,
      points3: points.map(([x, y]) => [(x - cx) / 100, -(y - cy) / 100, TUBE_Z_M] as [number, number, number]),
      // Bastantes segmentos para seguir cada doblez sin verse facetado (con tope para no cargar equipos modestos).
      segments: Math.min(2400, Math.max(8, Math.ceil(length * 3), points.length * 2)),
    }));
};

/** El acrílico es el rectángulo del tablero. */
export const acrylicSize = (design: NeonDesign) => ({ w: design.widthCm / 100, h: design.heightCm / 100 });

/** Tope de la luz total del cartel sobre la pared (se multiplica por 0.2 + reflejo de la pared). */
export const NIGHT_LIGHT_MAX = 1.1;
/** Tope de opacidad del resplandor plano: más alto tapa la textura de la pared. */
export const NIGHT_GLOW_MAX = 0.2;

export type NightLightLevel = { color: NeonColorId; meters: number; share: number; intensity: number; glow: number };

/**
 * Luz nocturna de cada color sobre la pared. La luz total crece con los metros de neón hasta un tope y se
 * reparte según los metros de cada color, así un cartel grande y de varios colores no quema la pared.
 */
export const nightLightLevels = (meters: { color: NeonColorId; meters: number }[], reflect: number): NightLightLevel[] => {
  const total = meters.reduce((s, m) => s + m.meters, 0);
  if (total <= 0) return [];
  const budget = (0.2 + reflect) * Math.min(NIGHT_LIGHT_MAX, 0.3 + 0.25 * total);
  return meters.map(({ color, meters: m }) => {
    const share = m / total;
    return {
      color,
      meters: m,
      share,
      intensity: budget * share,
      glow: Math.min(NIGHT_GLOW_MAX, (0.05 + reflect * 0.15) * (0.35 + share * 0.65)),
    };
  });
};

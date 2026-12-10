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
      segments: Math.max(8, Math.ceil(length)),
    }));
};

/** El acrílico es el rectángulo del tablero. */
export const acrylicSize = (design: NeonDesign) => ({ w: design.widthCm / 100, h: design.heightCm / 100 });

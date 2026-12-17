/**
 * Giro de los elementos de Neón Studio 3D. Con la y hacia abajo (como el tablero), un ángulo positivo
 * se ve en sentido horario.
 */
import type { Point } from './types';

/** Grados llevados a -180..180 y redondeados (0 si no es un número). */
export const normalizeDeg = (deg: unknown): number => {
  if (typeof deg !== 'number' || !Number.isFinite(deg)) return 0;
  const r = ((((Math.round(deg) + 180) % 360) + 360) % 360) - 180;
  return r === -180 ? 180 : r;
};

/** Gira los caminos `deg` grados alrededor de `pivot`. */
export const rotatePaths = (paths: Point[][], pivot: Point, deg: number): Point[][] => {
  const a = (normalizeDeg(deg) * Math.PI) / 180;
  if (!a) return paths;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const [px, py] = pivot;
  return paths.map((p) => p.map(([x, y]) => [px + (x - px) * c - (y - py) * s, py + (x - px) * s + (y - py) * c] as Point));
};

/** Gira un punto `deg` grados alrededor de `pivot`. */
export const rotatePoint = (p: Point, pivot: Point, deg: number): Point => rotatePaths([[p]], pivot, deg)[0][0];

/** Centro del recuadro de los caminos (o null si no hay puntos). */
export const pathsCenter = (paths: Point[][]): Point | null => {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of paths)
    for (const [x, y] of p) {
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
  return Number.isFinite(minX) ? [(minX + maxX) / 2, (minY + maxY) / 2] : null;
};

/** Ángulo (grados) del punto visto desde el centro. */
export const angleFrom = (center: Point, p: Point) => (Math.atan2(p[1] - center[1], p[0] - center[0]) * 180) / Math.PI;

/** Giro final: imantado a los múltiplos de 15° si está a menos de 4°, o de 15 en 15 con Shift. */
export const snapAngle = (deg: number, shift: boolean) => {
  const near = Math.round(deg / 15) * 15;
  return normalizeDeg(shift || Math.abs(deg - near) < 4 ? near : deg);
};

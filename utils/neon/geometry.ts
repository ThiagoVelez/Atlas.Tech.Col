/**
 * Geometría del neón: limpieza y suavizado de trazos a mano alzada, longitudes y metros por color.
 * Todo en centímetros (ver types.ts).
 */
import { NEON_COLORS } from './colors';
import { textToColoredPaths } from './font';
import { iconColoredPaths } from './icons';
import type { NeonColorId, NeonDesign, Point } from './types';

const dist = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1]);

const dedupe = (points: Point[]): Point[] =>
  points.filter((p, i) => Number.isFinite(p[0]) && Number.isFinite(p[1]) && (i === 0 || dist(p, points[i - 1]) > 1e-9));

/** Distancia de p al segmento ab. */
const segmentDistance = (p: Point, a: Point, b: Point) => {
  const len2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2;
  if (len2 === 0) return dist(p, a);
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / len2));
  return dist(p, [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
};

/** Ramer–Douglas–Peucker, después de quitar puntos repetidos o inválidos. */
export const simplify = (points: Point[], toleranceCm: number): Point[] => {
  const pts = dedupe(points);
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack: [number, number][] = [[0, pts.length - 1]];
  while (stack.length) {
    const [start, end] = stack.pop()!;
    let maxD = 0;
    let index = -1;
    for (let i = start + 1; i < end; i++) {
      const d = segmentDistance(pts[i], pts[start], pts[end]);
      if (d > maxD) [maxD, index] = [d, i];
    }
    if (index !== -1 && maxD > toleranceCm) {
      keep[index] = 1;
      stack.push([start, index], [index, end]);
    }
  }
  return pts.filter((_, i) => keep[i]);
};

const catmullRom = (p0: Point, p1: Point, p2: Point, p3: Point, t: number): Point => {
  const t2 = t * t;
  const t3 = t2 * t;
  const f = (a: number, b: number, c: number, d: number) =>
    0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
  return [f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])];
};

/**
 * Convierte un trazo a mano alzada en una curva continua de neón: quita el temblor (simplify con
 * `toleranceCm`, 0,3 cm por defecto) y pasa una curva Catmull-Rom por los puntos que quedan, con un punto cada `stepCm`.
 * Con menos de dos puntos distintos no hay camino.
 */
export const smoothPath = (points: Point[], stepCm = 0.5, toleranceCm = 0.3): Point[] => {
  const pts = simplify(points, toleranceCm);
  if (pts.length < 2) return [];
  const out: Point[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const n = Math.max(1, Math.ceil(dist(p1, p2) / stepCm));
    for (let k = 0; k < n; k++) out.push(k === 0 ? [p1[0], p1[1]] : catmullRom(p0, p1, p2, p3, k / n));
  }
  const last = pts[pts.length - 1];
  out.push([last[0], last[1]]);
  return out;
};

export const pathLength = (points: Point[]): number => {
  let total = 0;
  for (let i = 1; i < points.length; i++) total += dist(points[i - 1], points[i]);
  return total;
};

/** Todos los caminos de neón del diseño (trazos, letras e íconos) con el color de cada letra o parte, sin caminos de menos de dos puntos. */
export const designPaths = (design: NeonDesign): { color: NeonColorId; points: Point[] }[] => {
  const paths: { color: NeonColorId; points: Point[] }[] = [];
  for (const s of design.strokes) if (s.points.length >= 2) paths.push({ color: s.color, points: s.points });
  for (const t of design.texts) for (const p of textToColoredPaths(t)) if (p.points.length >= 2) paths.push({ color: p.color, points: p.points });
  for (const i of design.icons ?? []) for (const p of iconColoredPaths(i)) if (p.points.length >= 2) paths.push({ color: p.color, points: p.points });
  return paths;
};

/** Metros de neón por color (redondeados a centímetros), en el orden de la paleta; solo los usados. */
export const metersByColor = (design: NeonDesign): { color: NeonColorId; meters: number }[] => {
  const cm = new Map<NeonColorId, number>();
  for (const p of designPaths(design)) cm.set(p.color, (cm.get(p.color) ?? 0) + pathLength(p.points));
  return NEON_COLORS.filter((c) => cm.has(c.id)).map((c) => ({ color: c.id, meters: Math.round(cm.get(c.id)!) / 100 }));
};

export const designBounds = (design: NeonDesign): { minX: number; minY: number; maxX: number; maxY: number } | null => {
  let b: { minX: number; minY: number; maxX: number; maxY: number } | null = null;
  for (const p of designPaths(design)) {
    for (const [x, y] of p.points) {
      if (!b) b = { minX: x, minY: y, maxX: x, maxY: y };
      else {
        b.minX = Math.min(b.minX, x);
        b.minY = Math.min(b.minY, y);
        b.maxX = Math.max(b.maxX, x);
        b.maxY = Math.max(b.maxY, y);
      }
    }
  }
  return b;
};

// Dobleces de neón (en su propio archivo para que font.ts las use sin importar geometry.ts).
export { joinPaths, roundCorners } from './curves';

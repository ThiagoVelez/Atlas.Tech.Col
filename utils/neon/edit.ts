/** Operaciones del tablero sobre un elemento (trazo, texto o ícono) identificado por su id. */
import { textToPaths } from './font';
import { iconPaths } from './icons';
import type { NeonDesign, Point } from './types';

type Bounds = { minX: number; minY: number; maxX: number; maxY: number };

const segmentDistance = (p: Point, a: Point, b: Point) => {
  const len2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / len2));
  return Math.hypot(p[0] - (a[0] + t * (b[0] - a[0])), p[1] - (a[1] + t * (b[1] - a[1])));
};

/** Caminos de un elemento (un trazo o las letras de un texto). */
export const elementPaths = (design: NeonDesign, id: string): Point[][] => {
  const s = design.strokes.find((x) => x.id === id);
  if (s) return [s.points];
  const t = design.texts.find((x) => x.id === id);
  if (t) return textToPaths(t);
  const i = design.icons?.find((x) => x.id === id);
  return i ? iconPaths(i) : [];
};

const pathDistance = (paths: Point[][], p: Point) => {
  let best = Infinity;
  for (const path of paths) {
    if (path.length === 1) best = Math.min(best, Math.hypot(p[0] - path[0][0], p[1] - path[0][1]));
    for (let i = 1; i < path.length; i++) best = Math.min(best, segmentDistance(p, path[i - 1], path[i]));
  }
  return best;
};

/** El elemento más cercano a p, si está a menos de `tolerance` cm; el más reciente gana empates. */
export const hitTest = (design: NeonDesign, p: Point, tolerance: number): string | null => {
  let best: string | null = null;
  let bestD = tolerance;
  const ids = [...design.strokes.map((s) => s.id), ...design.texts.map((t) => t.id), ...(design.icons ?? []).map((i) => i.id)];
  for (const id of ids) {
    const d = pathDistance(elementPaths(design, id), p);
    if (d <= bestD) [best, bestD] = [id, d];
  }
  return best;
};

export const elementBounds = (design: NeonDesign, id: string): Bounds | null => {
  const pts = elementPaths(design, id).flat();
  if (!pts.length) return null;
  const xs = pts.map((q) => q[0]);
  const ys = pts.map((q) => q[1]);
  return { minX: Math.min(...xs), minY: Math.min(...ys), maxX: Math.max(...xs), maxY: Math.max(...ys) };
};

export const translateElement = (design: NeonDesign, id: string, dx: number, dy: number): NeonDesign => ({
  ...design,
  strokes: design.strokes.map((s) => (s.id === id ? { ...s, points: s.points.map(([x, y]) => [x + dx, y + dy] as Point) } : s)),
  texts: design.texts.map((t) => (t.id === id ? { ...t, x: t.x + dx, y: t.y + dy } : t)),
  ...(design.icons ? { icons: design.icons.map((i) => (i.id === id ? { ...i, x: i.x + dx, y: i.y + dy } : i)) } : {}),
});

const MIN_FACTOR = 0.05;
const MIN_TEXT_CM = 1;

export const scaleElement = (design: NeonDesign, id: string, factor: number, origin: Point): NeonDesign => {
  const f = Math.max(MIN_FACTOR, Number.isFinite(factor) ? factor : 1);
  const sc = ([x, y]: Point): Point => [origin[0] + (x - origin[0]) * f, origin[1] + (y - origin[1]) * f];
  return {
    ...design,
    strokes: design.strokes.map((s) => (s.id === id ? { ...s, points: s.points.map(sc) } : s)),
    texts: design.texts.map((t) => {
      if (t.id !== id) return t;
      const [x, y] = sc([t.x, t.y]);
      return { ...t, x, y, sizeCm: Math.max(MIN_TEXT_CM, t.sizeCm * f) };
    }),
    ...(design.icons
      ? {
          icons: design.icons.map((i) => {
            if (i.id !== id) return i;
            const [x, y] = sc([i.x, i.y]);
            return { ...i, x, y, sizeCm: Math.max(MIN_TEXT_CM, i.sizeCm * f) };
          }),
        }
      : {}),
  };
};

export const removeElement = (design: NeonDesign, id: string): NeonDesign => ({
  ...design,
  strokes: design.strokes.filter((s) => s.id !== id),
  texts: design.texts.filter((t) => t.id !== id),
  ...(design.icons ? { icons: design.icons.filter((i) => i.id !== id) } : {}),
});

const ids = (design: NeonDesign) => [...design.strokes.map((s) => s.id), ...design.texts.map((t) => t.id), ...(design.icons ?? []).map((i) => i.id)];

/**
 * Elemento para agarrar con el mouse: el tubo tocado o, si no, el elemento cuyo recuadro contiene el
 * punto (el más pequeño, para poder agarrar un ícono que está dentro de un marco).
 */
export const pickElement = (design: NeonDesign, p: Point, tolerance: number): string | null => {
  const hit = hitTest(design, p, tolerance);
  if (hit) return hit;
  let best: string | null = null;
  let bestArea = Infinity;
  for (const id of ids(design)) {
    const b = elementBounds(design, id);
    if (!b) continue;
    if (p[0] < b.minX - tolerance || p[0] > b.maxX + tolerance || p[1] < b.minY - tolerance || p[1] > b.maxY + tolerance) continue;
    const area = (b.maxX - b.minX + tolerance) * (b.maxY - b.minY + tolerance);
    if (area < bestArea) [best, bestArea] = [id, area];
  }
  return best;
};

/**
 * Letras en vector: el contorno real de cada letra (de la fuente) convertido en polígonos en cm.
 * Con ellos se dibuja el tablero, se arman las letras 3D, se corta la silueta y se calcula el área.
 */
import type { Point } from './types';

type Cmd =
  | { type: 'M' | 'L'; x: number; y: number }
  | { type: 'Q'; x1: number; y1: number; x: number; y: number }
  | { type: 'C'; x1: number; y1: number; x2: number; y2: number; x: number; y: number }
  | { type: 'Z' };

/** Lo que se usa de una fuente de opentype.js. */
export type GlyphFont = { getPath: (text: string, x: number, y: number, size: number, opts?: { kerning?: boolean }) => { commands: unknown[] } };

export type TextOutline = { polys: Point[][]; widthCm: number; heightCm: number };

const SAMPLE_SIZE = 100;

/** Convierte los comandos del camino en polilíneas cerradas (curvas muestreadas). */
export const commandsToPolys = (commands: readonly unknown[]): Point[][] => {
  const polys: Point[][] = [];
  let cur: Point[] = [];
  let last: Point = [0, 0];
  const close = () => {
    if (cur.length > 2) polys.push(cur);
    cur = [];
  };
  for (const raw of commands as Cmd[]) {
    switch (raw.type) {
      case 'M':
        close();
        last = [raw.x, raw.y];
        cur.push(last);
        break;
      case 'L':
        last = [raw.x, raw.y];
        cur.push(last);
        break;
      case 'Q': {
        const [x0, y0] = last;
        const n = 6;
        for (let i = 1; i <= n; i++) {
          const t = i / n;
          const a = (1 - t) * (1 - t);
          const b = 2 * (1 - t) * t;
          const c = t * t;
          cur.push([a * x0 + b * raw.x1 + c * raw.x, a * y0 + b * raw.y1 + c * raw.y]);
        }
        last = [raw.x, raw.y];
        break;
      }
      case 'C': {
        const [x0, y0] = last;
        const n = 8;
        for (let i = 1; i <= n; i++) {
          const t = i / n;
          const u = 1 - t;
          const a = u * u * u;
          const b = 3 * u * u * t;
          const c = 3 * u * t * t;
          const d = t * t * t;
          cur.push([a * x0 + b * raw.x1 + c * raw.x2 + d * raw.x, a * y0 + b * raw.y1 + c * raw.y2 + d * raw.y]);
        }
        last = [raw.x, raw.y];
        break;
      }
      case 'Z':
        close();
        break;
    }
  }
  close();
  // Sin el punto final repetido.
  return polys.map((p) => {
    const a = p[0];
    const b = p[p.length - 1];
    return Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6 ? p.slice(0, -1) : p;
  });
};

export const polysBox = (polys: readonly Point[][]) => {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of polys)
    for (const [x, y] of p) {
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
  return Number.isFinite(minX) ? { minX, minY, maxX, maxY } : null;
};

const cache = new Map<string, TextOutline>();

/**
 * Contorno de un texto con el alto pedido (de lo más alto a lo más bajo de sus letras), centrado
 * en el origen. Texto vacío: sin polígonos.
 */
export const textOutline = (font: GlyphFont, fontKey: string, text: string, heightCm: number): TextOutline => {
  const clean = text.replace(/\s+/g, ' ').trim();
  const key = `${fontKey}|${clean}`;
  let base = cache.get(key);
  if (!base) {
    const polys = clean ? commandsToPolys(font.getPath(clean, 0, 0, SAMPLE_SIZE, { kerning: true }).commands) : [];
    const box = polysBox(polys);
    if (!box) base = { polys: [], widthCm: 0, heightCm: 0 };
    else {
      const cx = (box.minX + box.maxX) / 2;
      const cy = (box.minY + box.maxY) / 2;
      base = {
        polys: polys.map((p) => p.map(([x, y]) => [x - cx, y - cy] as Point)),
        widthCm: box.maxX - box.minX,
        heightCm: box.maxY - box.minY,
      };
    }
    if (cache.size > 300) cache.clear();
    cache.set(key, base);
  }
  if (!base.heightCm) return base;
  const s = heightCm / base.heightCm;
  return { polys: base.polys.map((p) => p.map(([x, y]) => [x * s, y * s] as Point)), widthCm: base.widthCm * s, heightCm };
};

export const signedArea = (p: readonly Point[]) => {
  let a = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += (p[j][0] - p[i][0]) * (p[j][1] + p[i][1]);
  return a / 2;
};

export const pointInPoly = ([x, y]: Point, poly: readonly Point[]) => {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};

export type Shape2D = { outer: Point[]; holes: Point[][] };

/**
 * Agrupa los contornos en piezas con sus huecos (la "o" con su centro), por cuántos contornos
 * encierran a cada uno: par = pieza, impar = hueco. No depende del sentido en que gira la fuente.
 */
export const groupShapes = (polys: readonly Point[][]): Shape2D[] => {
  const valid = polys.filter((p) => p.length > 2 && Math.abs(signedArea(p)) > 1e-9);
  const absArea = valid.map((p) => Math.abs(signedArea(p)));
  const sample = valid.map((p) => {
    // Un punto apenas adentro del contorno: el medio del primer lado, corrido un poco hacia el centro.
    const [a, b] = [p[0], p[1]];
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as Point;
  });
  const containers = valid.map((_, i) =>
    valid.map((q, j) => j).filter((j) => j !== i && absArea[j] > absArea[i] && pointInPoly(sample[i], valid[j])),
  );
  const shapes = new Map<number, Shape2D>();
  valid.forEach((p, i) => {
    if (containers[i].length % 2 === 0) shapes.set(i, { outer: p, holes: [] });
  });
  valid.forEach((p, i) => {
    if (containers[i].length % 2 === 0) return;
    // Hueco del contorno más chico que lo encierra.
    const parent = containers[i].reduce((best, j) => (absArea[j] < absArea[best] ? j : best), containers[i][0]);
    shapes.get(parent)?.holes.push(p);
  });
  return [...shapes.values()];
};

/** Área de un conjunto de contornos (piezas menos huecos), en cm². */
export const polysArea = (polys: readonly Point[][]) =>
  groupShapes(polys).reduce((sum, s) => sum + Math.abs(signedArea(s.outer)) - s.holes.reduce((h, p) => h + Math.abs(signedArea(p)), 0), 0);

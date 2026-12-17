/**
 * Convierte una imagen (píxeles RGBA) en piezas de acrílico, sin servidor:
 * - `shape`: el dibujo con sus huecos (la forma que se corta en acrílico de color o espejo).
 * - `outline`: la silueta de afuera con un pequeño margen (el corte de la pieza impresa).
 * Si la imagen tiene transparencia (PNG, WEBP, SVG), el dibujo es lo opaco; si no, lo que se distingue
 * del color del fondo (el de los bordes). Todo sale normalizado: ancho 1, centrado en el recuadro
 * de la silueta (y hacia abajo), con `aspect` = alto / ancho y `crop` = ese recuadro en píxeles.
 */
import { simplify } from '../neon/geometry';
import { fillSmallHoles, openMask, smoothMask, traceContours, type Mask } from '../neon/trace';
import { polysBox } from './glyphs';
import { maskOutlines } from './plate';
import type { Point } from './types';

export type TracedLogo = { shape: Point[][]; outline: Point[][]; aspect: number; crop: { x: number; y: number; w: number; h: number } };

const MAX_POINTS = 2500;

/** Color del fondo: el promedio de los píxeles del borde. */
export const borderColor = (rgba: ArrayLike<number>, w: number, h: number) => {
  const sum = [0, 0, 0];
  let n = 0;
  const add = (i: number) => {
    for (let c = 0; c < 3; c++) sum[c] += rgba[i * 4 + c];
    n++;
  };
  for (let x = 0; x < w; x++) {
    add(x);
    add((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    add(y * w);
    add(y * w + w - 1);
  }
  return sum.map((v) => v / n);
};

export const hasTransparency = (rgba: ArrayLike<number>, w: number, h: number) => {
  let clear = 0;
  for (let i = 3; i < w * h * 4; i += 4) if (rgba[i] < 128) clear++;
  return clear > w * h * 0.02;
};

/** Máscara del dibujo (1 = acrílico). `invert`: usar lo que se parece al fondo (por ejemplo lo claro). */
export const inkMask = (rgba: ArrayLike<number>, w: number, h: number, invert = false, tolerance = 48): Mask => {
  const data = new Uint8Array(w * h);
  if (hasTransparency(rgba, w, h)) {
    for (let i = 0; i < data.length; i++) data[i] = rgba[i * 4 + 3] >= 128 ? 1 : 0;
  } else {
    const bg = borderColor(rgba, w, h);
    for (let i = 0; i < data.length; i++) {
      const d = Math.abs(rgba[i * 4] - bg[0]) + Math.abs(rgba[i * 4 + 1] - bg[1]) + Math.abs(rgba[i * 4 + 2] - bg[2]);
      data[i] = d > tolerance * 3 ? 1 : 0;
    }
  }
  if (invert) for (let i = 0; i < data.length; i++) data[i] = data[i] ? 0 : 1;
  return { width: w, height: h, data };
};

const countPoints = (polys: Point[][]) => polys.reduce((s, p) => s + p.length, 0);

/** Simplifica hasta que el total de puntos quepa en el guardado. */
const fitPoints = (polys: Point[][], tol: number): Point[][] => {
  let out = polys.map((p) => simplify(p, tol));
  for (let t = tol * 1.6; countPoints(out) > MAX_POINTS && t < 50; t *= 1.6) out = polys.map((p) => simplify(p, t));
  return out.filter((p) => p.length > 2);
};

export const traceLogoPixels = (rgba: ArrayLike<number>, w: number, h: number, opts: { invert?: boolean } = {}): TracedLogo | null => {
  const size = Math.max(w, h);
  const unit = size / 400;
  // Limpieza: sin motas ni bordes dentados del JPEG, y sin poros diminutos.
  const raw = inkMask(rgba, w, h, opts.invert);
  const clean = smoothMask(fillSmallHoles(openMask(raw, unit), (unit * 3) ** 2), Math.max(1, unit));
  let ink = 0;
  for (const v of clean.data) ink += v;
  // Nada que cortar, o la imagen entera (no se distinguió el dibujo del fondo).
  if (ink < w * h * 0.002 || ink > w * h * 0.995) return null;
  const shapePx = traceContours(clean).filter((p) => p.length > 4);
  const outlinePx = maskOutlines(clean, Math.max(2, size * 0.015), size * 0.02, unit * 0.7);
  const box = polysBox(outlinePx.length ? outlinePx : shapePx);
  if (!box) return null;
  const bw = Math.max(1, box.maxX - box.minX);
  const bh = Math.max(1, box.maxY - box.minY);
  const norm = (polys: Point[][]) => polys.map((p) => p.map(([x, y]) => [(x - box.minX) / bw - 0.5, (y - box.minY) / bw - bh / bw / 2] as Point));
  return {
    shape: norm(fitPoints(shapePx, unit * 0.6)),
    outline: norm(fitPoints(outlinePx, unit * 0.6)),
    aspect: bh / bw,
    crop: { x: box.minX, y: box.minY, w: bw, h: bh },
  };
};

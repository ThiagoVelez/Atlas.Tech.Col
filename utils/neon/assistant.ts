/**
 * "Armar cartel": arma un diseño de neón con los logos o dibujos trazados de las fotos (trace.ts) y
 * el texto que escribió el cliente, repartidos en el cartel sin montarse.
 */
import { smoothPath } from './geometry';
import { textToPaths } from './font';
import { fitPaths, type Box } from './trace';
import type { NeonColorId, NeonStroke, NeonText, Point, TextStyle } from './types';

export type SignLayout = 'arriba' | 'izquierda';

export type SignInput = {
  widthCm: number;
  heightCm: number;
  /** Caminos de cada logo (en las unidades de su imagen) y su color. */
  logos: { paths: Point[][]; color: NeonColorId }[];
  /** Una línea de texto por renglón (los vacíos se ignoran). */
  lines: string[];
  style: TextStyle;
  color: NeonColorId;
  /** Dónde va el logo respecto al texto. */
  layout: SignLayout;
};

/** Alto del renglón respecto al alto de las mayúsculas (deja lugar a las letras que bajan). */
const LINE = 1.4;
const MAX_STROKES = 180;
const MAX_POINTS = 1900;

const newId = () => Math.random().toString(36).slice(2, 10);

const bounds = (paths: Point[][]) => {
  const pts = paths.flat();
  if (!pts.length) return null;
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
};

/** Renglones de texto centrados dentro de `box`, del mayor tamaño que quepa. */
export const layoutLines = (lines: string[], box: Box, style: TextStyle, color: NeonColorId): NeonText[] => {
  const clean = lines.map((l) => l.replace(/\s+/g, ' ').trim().slice(0, 60)).filter(Boolean);
  if (!clean.length) return [];
  const probe = (content: string, sizeCm: number): NeonText => ({ id: newId(), content, x: 0, y: 0, sizeCm, color, style });
  // Ancho de cada renglón con letras de 10 cm.
  const widths = clean.map((c) => {
    const b = bounds(textToPaths(probe(c, 10)));
    return b ? b.maxX - b.minX : 1;
  });
  const byHeight = box.h / (clean.length * LINE - (LINE - 1));
  const byWidth = Math.min(...widths.map((w) => (box.w / Math.max(1e-6, w)) * 10));
  const size = Math.max(2, Math.min(byHeight, byWidth));
  const blockH = size * (clean.length * LINE - (LINE - 1));
  const top = box.y + (box.h - blockH) / 2;
  return clean.map((content, i) => {
    const t = probe(content, size);
    const b = bounds(textToPaths(t));
    const w = b ? b.maxX - b.minX : 0;
    const x = box.x + (box.w - w) / 2 - (b?.minX ?? 0);
    return { ...t, x, y: top + i * size * LINE };
  });
};

/** Trazos de neón de los logos, uno al lado del otro dentro de `box`. */
export const layoutLogos = (logos: SignInput['logos'], box: Box): NeonStroke[] => {
  const used = logos.filter((l) => l.paths.length);
  if (!used.length) return [];
  const gap = box.w * 0.04;
  const cellW = (box.w - gap * (used.length - 1)) / used.length;
  const strokes: NeonStroke[] = [];
  used.forEach((logo, i) => {
    const cell = { x: box.x + i * (cellW + gap), y: box.y, w: cellW, h: box.h };
    for (const path of fitPaths(logo.paths, cell)) {
      const points = smoothPath(path).slice(0, MAX_POINTS);
      if (points.length >= 2 && strokes.length < MAX_STROKES) strokes.push({ id: newId(), color: logo.color, points });
    }
  });
  return strokes;
};

/** Diseño armado: logos y texto repartidos en el cartel con margen. */
export const buildSign = (input: SignInput): { strokes: NeonStroke[]; texts: NeonText[] } => {
  const { widthCm: W, heightCm: H } = input;
  const m = Math.min(W, H) * 0.07;
  const inner: Box = { x: m, y: m, w: W - 2 * m, h: H - 2 * m };
  const hasLogos = input.logos.some((l) => l.paths.length);
  const hasText = input.lines.some((l) => l.trim());
  if (!hasLogos) return { strokes: [], texts: layoutLines(input.lines, inner, input.style, input.color) };
  if (!hasText) return { strokes: layoutLogos(input.logos, inner), texts: [] };
  let logoBox: Box;
  let textBox: Box;
  if (input.layout === 'izquierda') {
    const gap = inner.w * 0.05;
    logoBox = { ...inner, w: inner.w * 0.38 };
    textBox = { x: inner.x + logoBox.w + gap, y: inner.y, w: inner.w - logoBox.w - gap, h: inner.h };
  } else {
    const gap = inner.h * 0.06;
    logoBox = { ...inner, h: inner.h * 0.56 };
    textBox = { x: inner.x, y: inner.y + logoBox.h + gap, w: inner.w, h: inner.h - logoBox.h - gap };
  }
  return { strokes: layoutLogos(input.logos, logoBox), texts: layoutLines(input.lines, textBox, input.style, input.color) };
};

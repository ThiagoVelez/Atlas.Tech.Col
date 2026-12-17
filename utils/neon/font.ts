/**
 * Texto en neón con fuentes Hershey de trazo (cada letra es una línea, como se dobla el
 * neón flex). Cada letra puede llevar su propio color y su propia fuente (charColors, charStyles). Las fuentes solo traen ASCII: tildes, ñ, ü, ¿ y ¡ se arman aquí sobre la letra base.
 * Datos: utils/neon/hersheyFonts.json (ver scripts/neon-fuente.mjs; MIT).
 */
import fonts from './hersheyFonts.json';
import { joinPaths, roundCorners } from './curves';
import { normalizeDeg, pathsCenter, rotatePaths } from './rotate';
import type { NeonColorId, NeonText, Point, TextStyle } from './types';

type Glyph = { d: string; o: number };
const FONTS: Record<TextStyle, Glyph[]> = {
  recta: fonts.recta.chars,
  cursiva: fonts.cursiva.chars,
  manuscrita: fonts.manuscrita.chars,
  elegante: fonts.elegante.chars,
  clasica: fonts.clasica.chars,
  gotica: fonts.gotica.chars,
};

/** Fuentes en el orden en que se ofrecen, con su nombre en pantalla. */
export const TEXT_STYLES: readonly { id: TextStyle; label: string }[] = [
  { id: 'recta', label: 'Recta' },
  { id: 'cursiva', label: 'Cursiva' },
  { id: 'manuscrita', label: 'Manuscrita' },
  { id: 'elegante', label: 'Elegante' },
  { id: 'clasica', label: 'Clásica' },
  { id: 'gotica', label: 'Gótica' },
];

const STYLE_IDS = new Set<string>(TEXT_STYLES.map((s) => s.id));
export const isTextStyle = (v: unknown): v is TextStyle => typeof v === 'string' && STYLE_IDS.has(v);
export const textStyleLabel = (id: TextStyle): string => TEXT_STYLES.find((s) => s.id === id)?.label ?? id;

/** Las fuentes manuscritas tienen las minúsculas más bajas: ahí van las tildes. */
const SCRIPT_STYLES = new Set<TextStyle>(['cursiva', 'manuscrita', 'elegante']);

/** En la fuente, la mayúscula va de y = 1 (arriba) a y = 22 (línea base); la minúscula empieza en y = 8. */
const CAP_TOP = 1;
const CAP_HEIGHT = 21;
const X_HEIGHT_TOP = 8;
const SCRIPT_X_HEIGHT_TOP = 13;
const SPACE_UNITS = 16;

const BASE: Record<string, string> = {
  á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u', Á: 'A', É: 'E', Í: 'I', Ó: 'O', Ú: 'U',
  ñ: 'n', Ñ: 'N', ü: 'u', Ü: 'U', '¿': '?', '¡': '!',
};
const ACUTE = new Set('áéíóúÁÉÍÓÚ');
const TILDE = new Set('ñÑ');
const DIAERESIS = new Set('üÜ');
const INVERTED = new Set('¿¡');

/** "M4,1 L4,22 M..." → polilíneas en unidades de la fuente. */
const parseGlyph = (d: string): Point[][] => {
  const paths: Point[][] = [];
  for (const part of d.split('M').map((s) => s.trim()).filter(Boolean)) {
    const nums = part.replace(/L/g, ' ').trim().split(/[\s,]+/).map(Number);
    const path: Point[] = [];
    for (let i = 0; i + 1 < nums.length; i += 2) if (Number.isFinite(nums[i]) && Number.isFinite(nums[i + 1])) path.push([nums[i], nums[i + 1]]);
    if (path.length >= 2) paths.push(path);
  }
  return paths;
};

const glyphCache = new Map<string, Point[][]>();
const glyphPaths = (style: TextStyle, ch: string): { paths: Point[][]; advance: number } | null => {
  const glyph = FONTS[style][ch.charCodeAt(0) - 33];
  if (!glyph || ch.length !== 1) return null;
  const key = `${style}:${ch}`;
  if (!glyphCache.has(key)) glyphCache.set(key, parseGlyph(glyph.d));
  return { paths: glyphCache.get(key)!, advance: glyph.o * 2 };
};

/** Marcas sobre la letra (en unidades de la fuente), centradas en cx con la parte alta en top. */
const marks = (ch: string, cx: number, top: number): Point[][] => {
  if (ACUTE.has(ch)) return [[[cx - 1.5, top - 2.5], [cx + 1.5, top - 5.5]]];
  if (TILDE.has(ch)) return [[[cx - 4, top - 2.5], [cx - 2, top - 4.5], [cx + 2, top - 2.5], [cx + 4, top - 4.5]]];
  if (DIAERESIS.has(ch)) return [[[cx - 2.5, top - 4], [cx - 2.5, top - 2.5]], [[cx + 2.5, top - 4], [cx + 2.5, top - 2.5]]];
  return [];
};

const rotate180 = (paths: Point[][]): Point[][] => {
  const all = paths.flat();
  const cx = (Math.min(...all.map((p) => p[0])) + Math.max(...all.map((p) => p[0]))) / 2;
  const cy = (Math.min(...all.map((p) => p[1])) + Math.max(...all.map((p) => p[1]))) / 2;
  return paths.map((path) => path.map(([x, y]) => [2 * cx - x, 2 * cy - y] as Point));
};

/** Radio de doblez del texto, como fracción de su altura: el neón flex no hace esquinas vivas. */
const BEND_RADIUS = 0.08;

/** Color y fuente de la letra i (las del texto si no tiene propios). */
export const charColor = (text: NeonText, i: number): NeonColorId => text.charColors?.[i] ?? text.color;
export const charStyle = (text: NeonText, i: number): TextStyle => text.charStyles?.[i] ?? text.style;

export type TextPath = { points: Point[]; color: NeonColorId; charIndex: number };

/**
 * Caminos del texto en centímetros, ya ubicados en (text.x, text.y), con el color de su letra y la
 * posición de esa letra en content. Caracteres sin glifo se saltan.
 */
/** Letras del texto en línea recta (sin doblar esquinas) y su ancho en cm, del inicio al avance de la última letra. */
const layoutStraight = (text: NeonText): { raw: TextPath[]; width: number } => {
  const scale = text.sizeCm / CAP_HEIGHT;
  const raw: TextPath[] = [];
  let cursor = 0;
  let last = 0;
  // Se recorre por posición (no por punto de código) para que charColors/charStyles coincidan con content.
  for (let index = 0; index < text.content.length; index++) {
    const ch = text.content[index];
    if (ch === ' ') {
      cursor += SPACE_UNITS;
      continue;
    }
    const style = charStyle(text, index);
    const glyph = glyphPaths(style, BASE[ch] ?? ch);
    if (!glyph) {
      cursor += SPACE_UNITS;
      continue;
    }
    let paths = glyph.paths;
    if (INVERTED.has(ch)) paths = rotate180(paths);
    const upper = ch !== ch.toLowerCase();
    const xTop = SCRIPT_STYLES.has(style) ? SCRIPT_X_HEIGHT_TOP : X_HEIGHT_TOP;
    paths = joinPaths([...paths, ...marks(ch, glyph.advance / 2, upper ? CAP_TOP : xTop)]);
    const color = charColor(text, index);
    for (const path of paths) {
      raw.push({ points: path.map(([gx, gy]) => [text.x + (cursor + gx) * scale, text.y + (gy - CAP_TOP) * scale] as Point), color, charIndex: index });
    }
    cursor += glyph.advance;
    last = cursor;
  }
  return { raw, width: last * scale };
};

const unrotatedTextPaths = (text: NeonText): TextPath[] => {
  const { raw, width } = layoutStraight(text);
  const bend = (pts: Point[]) => roundCorners(pts, text.sizeCm * BEND_RADIUS);
  const arc = textArc(text);
  if (!arc) return raw.map((p) => ({ ...p, points: bend(p.points) }));
  return raw.map((p) => ({ ...p, points: bend(arcWarp(densify(p.points, text.sizeCm / 8), text, width, arc)) }));
};

/** Centro sobre el que gira el texto: el de su recuadro sin girar. */
export const textPivot = (text: NeonText): Point | null => pathsCenter(unrotatedTextPaths(text).map((p) => p.points));

/** Tubos del texto (girado si tiene `rotation`), con el color y la letra de cada uno. */
export const textToColoredPaths = (text: NeonText): TextPath[] => {
  const paths = unrotatedTextPaths(text);
  const deg = normalizeDeg(text.rotation);
  const pivot = deg ? pathsCenter(paths.map((p) => p.points)) : null;
  if (!pivot) return paths;
  return paths.map((p) => ({ ...p, points: rotatePaths([p.points], pivot, deg)[0] }));
};

/**
 * Radio del arco del texto (cm, a la mitad de la altura de las mayúsculas) y hacia dónde se curva:
 * 'arriba' sigue la parte de arriba de un círculo (como "SPICE ON WHEELS"), 'abajo' la de abajo
 * (como "EST 2010"), siempre leyéndose de izquierda a derecha. null = texto recto.
 */
export const textArc = (text: NeonText): { radius: number; side: 'arriba' | 'abajo' } | null => {
  const a = text.arcCm;
  if (typeof a !== 'number' || !Number.isFinite(a) || a === 0) return null;
  return { radius: Math.max(Math.abs(a), text.sizeCm * MIN_ARC_FACTOR), side: a > 0 ? 'arriba' : 'abajo' };
};

/** El arco más cerrado permitido, en alturas de letra (más cerrado, las letras se aplastan por dentro). */
export const MIN_ARC_FACTOR = 1.2;

/** Centro del círculo que sigue el texto en arco (cm del cartel). */
export const textArcCenter = (text: NeonText, widthCm: number, arc: { radius: number; side: 'arriba' | 'abajo' }): Point => {
  const cx = text.x + widthCm / 2;
  const half = text.sizeCm / 2;
  return arc.side === 'arriba' ? [cx, text.y + arc.radius + half] : [cx, text.y - arc.radius + half];
};

/** Ancho del texto recto (cm), del inicio al avance de la última letra. */
export const textWidth = (text: NeonText): number => layoutStraight(text).width;

/** Puntos intermedios para que los tramos largos (la barra de la T) también se curven. */
const densify = (pts: Point[], step: number): Point[] => {
  const out: Point[] = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]];
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let k = 1; k <= n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  return out;
};

/** Lleva el texto recto al arco: la distancia a lo largo se vuelve ángulo y la altura, radio. */
const arcWarp = (pts: Point[], text: NeonText, widthCm: number, arc: { radius: number; side: 'arriba' | 'abajo' }): Point[] => {
  const [cx, cy] = textArcCenter(text, widthCm, arc);
  const half = text.sizeCm / 2;
  return pts.map(([x, y]) => {
    const s = x - cx;
    const d = y - text.y;
    const theta = s / arc.radius;
    if (arc.side === 'arriba') {
      const r = arc.radius + half - d;
      return [cx + r * Math.sin(theta), cy - r * Math.cos(theta)] as Point;
    }
    const r = arc.radius - half + d;
    return [cx + r * Math.sin(theta), cy + r * Math.cos(theta)] as Point;
  });
};

/** Caminos del texto en centímetros (sin color), ya ubicados en (text.x, text.y). */
export const textToPaths = (text: NeonText): Point[][] => textToColoredPaths(text).map((p) => p.points);

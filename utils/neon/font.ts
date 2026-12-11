/**
 * Texto en neón con fuentes Hershey de trazo (cada letra es una línea, como se dobla el
 * neón flex). Cada letra puede llevar su propio color y su propia fuente (charColors, charStyles). Las fuentes solo traen ASCII: tildes, ñ, ü, ¿ y ¡ se arman aquí sobre la letra base.
 * Datos: utils/neon/hersheyFonts.json (ver scripts/neon-fuente.mjs; MIT).
 */
import fonts from './hersheyFonts.json';
import { joinPaths, roundCorners } from './curves';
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
export const textToColoredPaths = (text: NeonText): TextPath[] => {
  const scale = text.sizeCm / CAP_HEIGHT;
  const out: TextPath[] = [];
  let cursor = 0;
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
      const placed = path.map(([gx, gy]) => [text.x + (cursor + gx) * scale, text.y + (gy - CAP_TOP) * scale] as Point);
      out.push({ points: roundCorners(placed, text.sizeCm * BEND_RADIUS), color, charIndex: index });
    }
    cursor += glyph.advance;
  }
  return out;
};

/** Caminos del texto en centímetros (sin color), ya ubicados en (text.x, text.y). */
export const textToPaths = (text: NeonText): Point[][] => textToColoredPaths(text).map((p) => p.points);

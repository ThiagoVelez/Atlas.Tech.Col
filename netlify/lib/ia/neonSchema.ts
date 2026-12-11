/**
 * Formato de los carteles que dibuja la IA en Neón Studio 3D. Lo usan el servidor (para
 * validar el diseño que manda el navegador) y la página (para leer la respuesta de la IA).
 * Lienzo normalizado de 0 a 100 en x (derecha) y en y (abajo), compacto para gastar pocos tokens:
 * {"trazos":[{"c":"rojo","p":[x1,y1,x2,y2,...]}],"textos":[{"t":"TEXTO","x":10,"y":70,"h":12,"c":"amarillo","e":"recta"}],
 *  "iconos":[{"i":"coffee","x":10,"y":10,"h":40,"c":"blanco-calido"}]}
 * Los íconos son del catálogo (Tabler Icons): la IA solo los elige y los ubica, no los dibuja punto por punto.
 */
import { isNeonColor } from '../../../utils/neon/colors';
import { isTextStyle, textToPaths } from '../../../utils/neon/font';
import { simplify, smoothPath } from '../../../utils/neon/geometry';
import { isIconId } from '../../../utils/neon/iconSearch';
import type { NeonColorId, NeonDesign, NeonText, Point, TextStyle } from '../../../utils/neon/types';

export type AINeonDraft = {
  strokes: { color: NeonColorId; points: Point[] }[];
  texts: { content: string; x: number; y: number; h: number; color: NeonColorId; style: TextStyle }[];
  icons: { icon: string; x: number; y: number; h: number; color: NeonColorId }[];
};

export type NeonWire = {
  trazos: { c: NeonColorId; p: number[] }[];
  textos: { t: string; x: number; y: number; h: number; c: NeonColorId; e: TextStyle }[];
  iconos: { i: string; x: number; y: number; h: number; c: NeonColorId }[];
};

export const MAX_AI_STROKES = 40;
export const MAX_AI_POINTS = 200;
export const MAX_AI_TEXTS = 6;
export const MAX_AI_TEXT_CHARS = 40;
export const MAX_AI_ICONS = 12;
const MIN_ICON_H = 5;
const MAX_ICON_H = 90;
export const INVALID_DRAWING = 'La IA no devolvió un dibujo válido. Intenta describirlo de otra forma.';

const clamp100 = (n: number) => Math.min(100, Math.max(0, n));
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** Lee un objeto con el formato de la IA; descarta lo que no sirve. null si la forma general no es esa. */
export const draftFromWire = (raw: unknown): AINeonDraft | null => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const trazos = obj.trazos ?? [];
  const textos = obj.textos ?? [];
  const iconos = obj.iconos ?? [];
  if (!Array.isArray(trazos) || !Array.isArray(textos) || !Array.isArray(iconos)) return null;

  const strokes: AINeonDraft['strokes'] = [];
  for (const item of trazos) {
    if (strokes.length >= MAX_AI_STROKES) break;
    const s = item as { c?: unknown; p?: unknown } | null;
    if (!s || !isNeonColor(s.c) || !Array.isArray(s.p)) continue;
    const points: Point[] = [];
    for (let i = 0; i + 1 < s.p.length && points.length < MAX_AI_POINTS; i += 2) {
      const [x, y] = [s.p[i], s.p[i + 1]];
      if (num(x) && num(y)) points.push([clamp100(x), clamp100(y)]);
    }
    if (points.length >= 2) strokes.push({ color: s.c, points });
  }

  const texts: AINeonDraft['texts'] = [];
  for (const item of textos) {
    if (texts.length >= MAX_AI_TEXTS) break;
    const t = item as { t?: unknown; x?: unknown; y?: unknown; h?: unknown; c?: unknown; e?: unknown } | null;
    if (!t || typeof t.t !== 'string' || !isNeonColor(t.c) || !num(t.x) || !num(t.y) || !num(t.h)) continue;
    const content = t.t.replace(/\s+/g, ' ').trim().slice(0, MAX_AI_TEXT_CHARS);
    if (!content) continue;
    const h = Math.min(60, Math.max(2, t.h));
    texts.push({ content, x: clamp100(t.x), y: clamp100(t.y), h, color: t.c, style: isTextStyle(t.e) ? t.e : 'recta' });
  }
  const icons: AINeonDraft['icons'] = [];
  for (const item of iconos) {
    if (icons.length >= MAX_AI_ICONS) break;
    const i = item as { i?: unknown; x?: unknown; y?: unknown; h?: unknown; c?: unknown } | null;
    if (!i || !isIconId(i.i) || !isNeonColor(i.c) || !num(i.x) || !num(i.y) || !num(i.h)) continue;
    icons.push({ icon: i.i, x: clamp100(i.x), y: clamp100(i.y), h: Math.min(MAX_ICON_H, Math.max(MIN_ICON_H, i.h)), color: i.c });
  }
  return { strokes, texts, icons };
};

/** Lee la respuesta de la IA (JSON puro o dentro de ```json). */
export const parseAINeon = (
  text: string,
): { ok: true; draft: AINeonDraft; error?: undefined } | { ok: false; error: string; draft?: undefined } => {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end <= start) return { ok: false, error: INVALID_DRAWING };
  let raw: unknown;
  try {
    raw = JSON.parse(text.slice(start, end + 1));
  } catch {
    return { ok: false, error: INVALID_DRAWING };
  }
  const draft = draftFromWire(raw);
  if (!draft || (!draft.strokes.length && !draft.texts.length && !draft.icons.length)) return { ok: false, error: INVALID_DRAWING };
  return { ok: true, draft };
};

export const draftToWire = (draft: AINeonDraft): NeonWire => ({
  trazos: draft.strokes.map((s) => ({ c: s.color, p: s.points.flat() })),
  textos: draft.texts.map((t) => ({ t: t.content, x: t.x, y: t.y, h: t.h, c: t.color, e: t.style })),
  iconos: draft.icons.map((i) => ({ i: i.icon, x: i.x, y: i.y, h: i.h, c: i.color })),
});

const newId = () => Math.random().toString(36).slice(2, 10);

const textBox = (t: NeonText) => {
  const pts = textToPaths(t).flat();
  if (!pts.length) return null;
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
};

/** La IA calcula mal el ancho de las letras: si un texto no cabe, se achica y se corre dentro del cartel. */
const fitText = (t: NeonText, w: number, h: number): NeonText => {
  const m = Math.min(w, h) * 0.03;
  let b = textBox(t);
  if (!b) return t;
  const f = Math.min(1, (w - 2 * m) / Math.max(1e-6, b.maxX - b.minX), (h - 2 * m) / Math.max(1e-6, b.maxY - b.minY));
  let fitted = t;
  if (f < 1) {
    fitted = { ...t, sizeCm: t.sizeCm * f };
    b = textBox(fitted)!;
  }
  const dx = b.minX < 0 ? m - b.minX : b.maxX > w ? w - m - b.maxX : 0;
  const dy = b.minY < 0 ? m - b.minY : b.maxY > h ? h - m - b.maxY : 0;
  return dx || dy ? { ...fitted, x: fitted.x + dx, y: fitted.y + dy } : fitted;
};

/** Pasa el borrador de la IA (0–100) al tamaño del cartel, con curvas suaves de neón. */
export const draftToDesign = (draft: AINeonDraft, base: NeonDesign): NeonDesign => {
  const sx = base.widthCm / 100;
  const sy = base.heightCm / 100;
  // Los colores por letra y por parte no viajan a la IA: se conservan en los textos e íconos que siguen iguales.
  const oldTexts = [...base.texts];
  const keepTextStyle = (content: string) => {
    const i = oldTexts.findIndex((t) => t.content === content);
    if (i === -1) return {};
    const [t] = oldTexts.splice(i, 1);
    return { ...(t.charColors ? { charColors: t.charColors } : {}), ...(t.charStyles ? { charStyles: t.charStyles } : {}) };
  };
  const oldIcons = [...(base.icons ?? [])];
  const keepParts = (icon: string, color: NeonColorId) => {
    const i = oldIcons.findIndex((x) => x.icon === icon && x.color === color);
    if (i === -1) return {};
    const [x] = oldIcons.splice(i, 1);
    return x.partColors ? { partColors: x.partColors } : {};
  };
  return {
    ...base,
    strokes: draft.strokes
      .map((s) => ({ id: newId(), color: s.color, points: smoothPath(s.points.map(([x, y]) => [x * sx, y * sy] as Point)) }))
      .filter((s) => s.points.length >= 2),
    texts: draft.texts.map((t) =>
      fitText(
        { id: newId(), content: t.content, x: t.x * sx, y: t.y * sy, sizeCm: t.h * sy, color: t.color, style: t.style, ...keepTextStyle(t.content) },
        base.widthCm,
        base.heightCm,
      ),
    ),
    // Cuadrados del alto pedido, siempre dentro del cartel.
    icons: draft.icons.map((i) => {
      const sizeCm = Math.min(i.h * sy, base.widthCm, base.heightCm);
      const x = Math.min(Math.max(0, i.x * sx), base.widthCm - sizeCm);
      const y = Math.min(Math.max(0, i.y * sy), base.heightCm - sizeCm);
      return { id: newId(), icon: i.icon, x, y, sizeCm, color: i.color, ...keepParts(i.icon, i.color) };
    }),
  };
};

/** El diseño actual en el formato de la IA (pocos puntos, enteros), para pedirle cambios sobre él. */
export const designToDraft = (design: NeonDesign): AINeonDraft => {
  const nx = 100 / design.widthCm;
  const ny = 100 / design.heightCm;
  const toUnit = ([x, y]: Point): Point => [Math.round(clamp100(x * nx)), Math.round(clamp100(y * ny))];
  return {
    strokes: design.strokes
      .slice(0, MAX_AI_STROKES)
      .map((s) => ({ color: s.color, points: simplify(s.points, 1).map(toUnit).slice(0, MAX_AI_POINTS) }))
      .filter((s) => s.points.length >= 2),
    texts: design.texts.slice(0, MAX_AI_TEXTS).map((t) => ({
      content: t.content.slice(0, MAX_AI_TEXT_CHARS),
      x: Math.round(clamp100(t.x * nx)),
      y: Math.round(clamp100(t.y * ny)),
      h: Math.round(Math.min(60, Math.max(2, t.sizeCm * ny))),
      color: t.color,
      style: t.style,
    })),
    icons: (design.icons ?? []).slice(0, MAX_AI_ICONS).map((i) => ({
      icon: i.icon,
      x: Math.round(clamp100(i.x * nx)),
      y: Math.round(clamp100(i.y * ny)),
      h: Math.round(Math.min(MAX_ICON_H, Math.max(MIN_ICON_H, i.sizeCm * ny))),
      color: i.color,
    })),
  };
};

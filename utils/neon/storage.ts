/**
 * Guarda el último diseño en el navegador (localStorage) y lo valida al leerlo: un dato viejo,
 * corrupto o manipulado nunca llega al tablero; en ese caso se empieza con un diseño vacío.
 */
import { clampWidth, isNeonColor } from './colors';
import { isTextStyle } from './font';
import { normalizeDeg } from './rotate';
import { clampWallWidth } from './walls';
import { isIconId } from './iconSearch';
import type { NeonDesign, NeonIcon, NeonStroke, NeonText, Point, VectorNode } from './types';

export const STORAGE_KEY = 'atlastech:neon:v1';

const MAX_STROKES = 200;
const MAX_POINTS = 2000;
const MAX_TEXTS = 30;
const MAX_TEXT_CHARS = 60;

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const id = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= 64;

const parsePoints = (raw: unknown): Point[] | null => {
  if (!Array.isArray(raw) || raw.length > MAX_POINTS) return null;
  const pts: Point[] = [];
  for (const p of raw) {
    if (!Array.isArray(p) || p.length !== 2 || !num(p[0]) || !num(p[1])) return null;
    pts.push([p[0], p[1]]);
  }
  return pts;
};

const MAX_NODES = 500;
const point = (v: unknown): v is Point => Array.isArray(v) && v.length === 2 && num(v[0]) && num(v[1]);

/** Nodos de un trazo vectorial; si alguno no es válido se descartan todos (el trazo queda con sus puntos). */
const parseNodes = (raw: unknown): VectorNode[] | undefined => {
  if (!Array.isArray(raw) || raw.length < 2 || raw.length > MAX_NODES) return undefined;
  const nodes: VectorNode[] = [];
  for (const n of raw) {
    const v = n as Partial<VectorNode> | null;
    if (!v || !point(v.p) || !point(v.i) || !point(v.o)) return undefined;
    nodes.push({ p: [v.p[0], v.p[1]], i: [v.i[0], v.i[1]], o: [v.o[0], v.o[1]], ...(v.corner === true ? { corner: true } : {}) });
  }
  return nodes;
};

const parseStroke = (raw: unknown): NeonStroke | null => {
  const s = raw as Partial<NeonStroke> | null;
  if (!s || !id(s.id) || !isNeonColor(s.color)) return null;
  const points = parsePoints(s.points);
  if (!points) return null;
  const nodes = parseNodes(s.nodes);
  return { id: s.id, color: s.color, points, ...(nodes ? { nodes, ...(s.closed === true ? { closed: true } : {}) } : {}) };
};

/** Colores o fuentes por letra/parte: un valor válido o null en cada posición; lo demás se descarta. */
const parsePerPart = <T,>(raw: unknown, max: number, valid: (v: unknown) => v is T): (T | null)[] | undefined => {
  if (!Array.isArray(raw) || raw.length === 0) return undefined;
  const out = raw.slice(0, max).map((v) => (valid(v) ? v : null));
  return out.some((v) => v !== null) ? out : undefined;
};

const MAX_ICON_PARTS = 64;
/** Foto base de hasta ~2,5 MB (se reduce al subirla, así que esto solo frena datos manipulados). */
export const MAX_PHOTO_CHARS = 3_500_000;
export const isPhotoDataUrl = (v: unknown): v is string =>
  typeof v === 'string' && v.length <= MAX_PHOTO_CHARS && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v);

const parseText = (raw: unknown): NeonText | null => {
  const t = raw as Partial<NeonText> | null;
  if (!t || !id(t.id) || !isNeonColor(t.color)) return null;
  if (typeof t.content !== 'string' || t.content.length > MAX_TEXT_CHARS) return null;
  if (!num(t.x) || !num(t.y) || !num(t.sizeCm) || t.sizeCm <= 0) return null;
  if (!isTextStyle(t.style)) return null;
  const charColors = parsePerPart(t.charColors, MAX_TEXT_CHARS, isNeonColor);
  const charStyles = parsePerPart(t.charStyles, MAX_TEXT_CHARS, isTextStyle);
  return {
    id: t.id,
    content: t.content,
    x: t.x,
    y: t.y,
    sizeCm: t.sizeCm,
    color: t.color,
    style: t.style,
    ...(charColors ? { charColors } : {}),
    ...(charStyles ? { charStyles } : {}),
    ...(num(t.arcCm) && t.arcCm !== 0 && Math.abs(t.arcCm) <= 2000 ? { arcCm: t.arcCm } : {}),
    ...(normalizeDeg(t.rotation) ? { rotation: normalizeDeg(t.rotation) } : {}),
  };
};

const MAX_ICONS = 60;

const parseIcon = (raw: unknown): NeonIcon | null => {
  const i = raw as Partial<NeonIcon> | null;
  if (!i || !id(i.id) || !isNeonColor(i.color) || !isIconId(i.icon)) return null;
  if (!num(i.x) || !num(i.y) || !num(i.sizeCm) || i.sizeCm <= 0) return null;
  const partColors = parsePerPart(i.partColors, MAX_ICON_PARTS, isNeonColor);
  return {
    id: i.id,
    icon: i.icon,
    x: i.x,
    y: i.y,
    sizeCm: i.sizeCm,
    color: i.color,
    ...(partColors ? { partColors } : {}),
    ...(normalizeDeg(i.rotation) ? { rotation: normalizeDeg(i.rotation) } : {}),
  };
};

export const parseDesign = (raw: unknown): NeonDesign | null => {
  const d = raw as Partial<NeonDesign> | null;
  if (!d || typeof d !== 'object' || d.version !== 1) return null;
  if (!num(d.widthCm) || !num(d.heightCm) || d.heightCm <= 0 || typeof d.wallId !== 'string' || d.wallId.length > 40) return null;
  if (!Array.isArray(d.strokes) || d.strokes.length > MAX_STROKES) return null;
  if (!Array.isArray(d.texts) || d.texts.length > MAX_TEXTS) return null;
  const strokes = d.strokes.map(parseStroke);
  const texts = d.texts.map(parseText);
  if (strokes.some((s) => !s) || texts.some((t) => !t)) return null;
  return {
    version: 1,
    widthCm: clampWidth(d.widthCm),
    heightCm: d.heightCm,
    wallId: d.wallId,
    strokes: strokes as NeonStroke[],
    texts: texts as NeonText[],
    ...(Array.isArray(d.icons) ? { icons: d.icons.slice(0, MAX_ICONS).map(parseIcon).filter((i): i is NeonIcon => !!i) } : {}),
    ...(typeof d.acrylic === 'boolean' ? { acrylic: d.acrylic } : {}),
    ...(d.acrylicShape === 'tablero' || d.acrylicShape === 'ajustado' || d.acrylicShape === 'silueta' ? { acrylicShape: d.acrylicShape } : {}),
    ...(typeof d.acrylicMarginCm === 'number' && Number.isFinite(d.acrylicMarginCm) ? { acrylicMarginCm: d.acrylicMarginCm } : {}),
    ...(isPhotoDataUrl(d.basePhoto) ? { basePhoto: d.basePhoto } : {}),
    ...(isPhotoDataUrl(d.wallPhoto) ? { wallPhoto: d.wallPhoto } : {}),
    ...(num(d.wallPhotoWidthCm) ? { wallPhotoWidthCm: clampWallWidth(d.wallPhotoWidthCm) } : {}),
  };
};

export const loadDesign = (storage: Storage): NeonDesign | null => {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    return raw ? parseDesign(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
};

export const saveDesign = (storage: Storage, design: NeonDesign): void => {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(design));
  } catch {
    // Sin espacio o almacenamiento bloqueado (modo privado): el diseño sigue en pantalla, solo no se guarda.
  }
};

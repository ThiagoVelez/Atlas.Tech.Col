/** Operaciones del tablero sobre un elemento (trazo, texto o ícono) identificado por su id. */
import { textPivot, textToColoredPaths, textToPaths } from './font';
import { iconColoredPaths, iconPaths, iconPivot } from './icons';
import { normalizeDeg, pathsCenter, rotatePoint } from './rotate';
import type { NeonColorId, NeonDesign, NeonStroke, NeonText, Point, TextStyle } from './types';
import { strokeFromVPath, strokeVPath } from './vector';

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

/** Aplica una transformación a los puntos del trazo y, si es vectorial, también a sus nodos y manijas. */
const mapStroke = (s: NeonStroke, f: (p: Point) => Point): NeonStroke => {
  if (!s.nodes) return { ...s, points: s.points.map(f) };
  // Vectorial: se transforman los nodos y la curva se vuelve a muestrear (así sigue al día con ellos).
  const path = strokeVPath(s);
  return strokeFromVPath(s, { closed: path.closed, nodes: path.nodes.map((n) => ({ ...n, p: f(n.p), i: f(n.i), o: f(n.o) })) });
};

export const translateElement = (design: NeonDesign, id: string, dx: number, dy: number): NeonDesign => ({
  ...design,
  strokes: design.strokes.map((s) => (s.id === id ? mapStroke(s, ([x, y]) => [x + dx, y + dy]) : s)),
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
    strokes: design.strokes.map((s) => (s.id === id ? mapStroke(s, sc) : s)),
    texts: design.texts.map((t) => {
      if (t.id !== id) return t;
      const [x, y] = sc([t.x, t.y]);
      const sizeCm = Math.max(MIN_TEXT_CM, t.sizeCm * f);
      return { ...t, x, y, sizeCm, ...(t.arcCm ? { arcCm: t.arcCm * (sizeCm / t.sizeCm) } : {}) };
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

/** Giro guardado del elemento (los trazos no lo guardan: sus puntos se giran de una vez). */
export const elementRotation = (design: NeonDesign, id: string): number =>
  normalizeDeg(design.texts.find((t) => t.id === id)?.rotation ?? design.icons?.find((i) => i.id === id)?.rotation ?? 0);

/** Centro sobre el que gira el elemento: el del texto o ícono sin girar, o el del recuadro del trazo. */
export const elementPivot = (design: NeonDesign, id: string): Point | null => {
  const t = design.texts.find((x) => x.id === id);
  if (t) return textPivot(t);
  const i = design.icons?.find((x) => x.id === id);
  if (i) return iconPivot(i);
  const s = design.strokes.find((x) => x.id === id);
  return s ? pathsCenter([s.points]) : null;
};

/**
 * Gira el elemento `delta` grados. Textos e íconos guardan su giro (se puede volver a recto); los trazos
 * giran sus puntos (y nodos) alrededor de `pivot`, o del centro de su recuadro.
 */
export const rotateElement = (design: NeonDesign, id: string, delta: number, pivot?: Point | null): NeonDesign => {
  const d = normalizeDeg(delta);
  if (!d) return design;
  const turn = (old: number | undefined) => {
    const r = normalizeDeg((old ?? 0) + d);
    return r ? { rotation: r } : {};
  };
  const strokePivot = pivot ?? elementPivot(design, id);
  return {
    ...design,
    strokes: design.strokes.map((s) => (s.id === id && strokePivot ? mapStroke(s, (p) => rotatePoint(p, strokePivot, d)) : s)),
    texts: design.texts.map((t) => {
      if (t.id !== id) return t;
      const { rotation, ...rest } = t;
      return { ...rest, ...turn(rotation) };
    }),
    ...(design.icons
      ? {
          icons: design.icons.map((i) => {
            if (i.id !== id) return i;
            const { rotation, ...rest } = i;
            return { ...rest, ...turn(rotation) };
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

/** ¿Existe un elemento con ese id (trazo, texto o ícono)? */
export const hasElement = (design: NeonDesign, id: string): boolean => ids(design).includes(id);

// ── Partes: letras de un texto y tubos de un ícono ───────────────────────────

/** Parte tocada: en un texto, la posición de la letra en content; en un ícono, su tubo; en un trazo, 0. */
export type PartHit = { id: string; kind: 'stroke' | 'text' | 'icon'; part: number };

/** Caminos de cada parte de un elemento, para pintarla o resaltarla. */
export const elementParts = (design: NeonDesign, id: string): { part: number; points: Point[] }[] => {
  const s = design.strokes.find((x) => x.id === id);
  if (s) return [{ part: 0, points: s.points }];
  const t = design.texts.find((x) => x.id === id);
  if (t) return textToColoredPaths(t).map((p) => ({ part: p.charIndex, points: p.points }));
  const i = design.icons?.find((x) => x.id === id);
  return i ? iconColoredPaths(i).map((p) => ({ part: p.part, points: p.points })) : [];
};

/** La letra o el tubo más cercano a p (a menos de `tolerance` cm); el elemento más reciente gana empates. */
export const hitPart = (design: NeonDesign, p: Point, tolerance: number): PartHit | null => {
  let best: PartHit | null = null;
  let bestD = tolerance;
  const check = (id: string, kind: PartHit['kind']) => {
    for (const { part, points } of elementParts(design, id)) {
      const d = pathDistance([points], p);
      if (d <= bestD) [best, bestD] = [{ id, kind, part }, d];
    }
  };
  design.strokes.forEach((s) => check(s.id, 'stroke'));
  design.texts.forEach((t) => check(t.id, 'text'));
  (design.icons ?? []).forEach((i) => check(i.id, 'icon'));
  return best;
};

/** Arreglo por parte sin colas de null (para no guardar datos de más); vacío = undefined. */
const compact = <T,>(arr: (T | null)[]): (T | null)[] | undefined => {
  let end = arr.length;
  while (end > 0 && arr[end - 1] == null) end--;
  return end ? arr.slice(0, end).map((v) => v ?? null) : undefined;
};

const withField = <T extends object, K extends string, V>(obj: T, key: K, value: V | undefined): T => {
  const next = { ...obj } as Record<string, unknown>;
  if (value === undefined) delete next[key];
  else next[key] = value;
  return next as T;
};

/** Pinta una parte: la letra de un texto, el tubo de un ícono o el trazo entero. */
export const paintPart = (design: NeonDesign, hit: PartHit, color: NeonColorId): NeonDesign => {
  if (hit.kind === 'stroke') return { ...design, strokes: design.strokes.map((s) => (s.id === hit.id ? { ...s, color } : s)) };
  if (hit.kind === 'text') return { ...design, texts: design.texts.map((t) => (t.id === hit.id ? styleChars(t, [hit.part], { color }) : t)) };
  return {
    ...design,
    icons: (design.icons ?? []).map((i) => {
      if (i.id !== hit.id) return i;
      const parts = [...(i.partColors ?? [])];
      while (parts.length <= hit.part) parts.push(null);
      parts[hit.part] = color === i.color ? null : color;
      return withField(i, 'partColors', compact(parts));
    }),
  };
};

/** Pinta varias partes de un ícono; con `parts` vacío o ausente, todo el ícono (y se borran los colores por parte). */
export const paintIconParts = (design: NeonDesign, id: string, color: NeonColorId, parts?: number[]): NeonDesign => {
  if (!parts?.length) {
    return { ...design, icons: (design.icons ?? []).map((i) => (i.id === id ? withField({ ...i, color }, 'partColors', undefined) : i)) };
  }
  return parts.reduce((d, part) => paintPart(d, { id, kind: 'icon', part }, color), design);
};

/** Pinta un elemento entero con un color (y borra los colores por letra o por parte). */
export const paintElement = (design: NeonDesign, id: string, color: NeonColorId): NeonDesign => ({
  ...design,
  strokes: design.strokes.map((s) => (s.id === id ? { ...s, color } : s)),
  texts: design.texts.map((t) => (t.id === id ? withField({ ...t, color }, 'charColors', undefined) : t)),
  ...(design.icons ? { icons: design.icons.map((i) => (i.id === id ? withField({ ...i, color }, 'partColors', undefined) : i)) } : {}),
});

// ── Edición de textos ───────────────────────────────────────────────────────

/**
 * Cambia color y/o fuente de las letras en `indices`. Si quedan todas iguales al texto, se guarda
 * solo el color o la fuente del texto (sin arreglos por letra).
 */
export const styleChars = (text: NeonText, indices: number[], change: { color?: NeonColorId; style?: TextStyle }): NeonText => {
  const n = text.content.length;
  const valid = indices.filter((i) => i >= 0 && i < n);
  if (!valid.length) return text;
  let next: NeonText = text;
  // Si se cambia todo el texto, el cambio va al texto y no a cada letra.
  const all = new Set(valid).size === n;
  if (change.color) {
    if (all) next = withField({ ...next, color: change.color }, 'charColors', undefined);
    else {
      const arr = Array.from({ length: n }, (_, i) => next.charColors?.[i] ?? null);
      for (const i of valid) arr[i] = change.color === next.color ? null : change.color;
      next = withField(next, 'charColors', compact(arr));
    }
  }
  if (change.style) {
    if (all) next = withField({ ...next, style: change.style }, 'charStyles', undefined);
    else {
      const arr = Array.from({ length: n }, (_, i) => next.charStyles?.[i] ?? null);
      for (const i of valid) arr[i] = change.style === next.style ? null : change.style;
      next = withField(next, 'charStyles', compact(arr));
    }
  }
  return next;
};

/**
 * Cambia el contenido de un texto conservando el color y la fuente de cada letra que no cambió:
 * las letras del principio y del final que coinciden se quedan con lo suyo, y las nuevas toman el
 * estilo de la letra anterior (o el del texto si van al principio).
 */
export const setTextContent = (text: NeonText, content: string): NeonText => {
  const old = text.content;
  let pre = 0;
  while (pre < old.length && pre < content.length && old[pre] === content[pre]) pre++;
  let suf = 0;
  while (suf < old.length - pre && suf < content.length - pre && old[old.length - 1 - suf] === content[content.length - 1 - suf]) suf++;
  const inserted = content.length - pre - suf;
  const remap = <T,>(arr: (T | null)[] | undefined): (T | null)[] | undefined => {
    if (!arr) return undefined;
    const get = (i: number) => arr[i] ?? null;
    const fill = pre > 0 ? get(pre - 1) : null;
    const out: (T | null)[] = [];
    for (let i = 0; i < pre; i++) out.push(get(i));
    for (let i = 0; i < inserted; i++) out.push(fill);
    for (let i = old.length - suf; i < old.length; i++) out.push(get(i));
    return compact(out);
  };
  let next: NeonText = { ...text, content };
  next = withField(next, 'charColors', remap(text.charColors));
  next = withField(next, 'charStyles', remap(text.charStyles));
  return next;
};

/** Reemplaza un texto del diseño. */
export const replaceText = (design: NeonDesign, text: NeonText): NeonDesign => ({
  ...design,
  texts: design.texts.map((t) => (t.id === text.id ? text : t)),
});

/**
 * Un texto recién puesto que se sale del cartel se achica y se corre hasta quedar dentro, con un
 * pequeño margen (así no queda media palabra afuera del tablero).
 */
export const fitTextToBoard = (text: NeonText, widthCm: number, heightCm: number): NeonText => {
  const box = (t: NeonText) => {
    const pts = textToPaths(t).flat();
    if (!pts.length) return null;
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
  };
  const m = Math.min(widthCm, heightCm) * 0.04;
  let b = box(text);
  if (!b) return text;
  const f = Math.min(1, (widthCm - 2 * m) / Math.max(1e-6, b.maxX - b.minX), (heightCm - 2 * m) / Math.max(1e-6, b.maxY - b.minY));
  let next = text;
  if (f < 1) {
    next = { ...text, sizeCm: text.sizeCm * f };
    b = box(next)!;
  }
  const dx = b.minX < m ? m - b.minX : b.maxX > widthCm - m ? widthCm - m - b.maxX : 0;
  const dy = b.minY < m ? m - b.minY : b.maxY > heightCm - m ? heightCm - m - b.maxY : 0;
  return dx || dy ? { ...next, x: next.x + dx, y: next.y + dy } : next;
};

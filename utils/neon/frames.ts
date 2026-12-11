/**
 * Marcos de neón con un clic (el aro alrededor del logo, doble aro, rectángulo de esquinas suaves u
 * óvalo) y el texto en arco ajustado a un aro. Todo en centímetros (ver types.ts).
 */
import { designBounds, designPaths } from './geometry';
import { MIN_ARC_FACTOR, textWidth } from './font';
import type { NeonColorId, NeonDesign, NeonStroke, NeonText, Point } from './types';

export type FrameShape = 'circulo' | 'doble' | 'redondeado' | 'ovalo';
/** 'diseno' = rodea el neón que ya está; 'cartel' = al borde del cartel. */
export type FrameFit = 'diseno' | 'cartel';

export const FRAME_SHAPES: readonly { id: FrameShape; label: string }[] = [
  { id: 'circulo', label: 'Aro' },
  { id: 'doble', label: 'Doble aro' },
  { id: 'redondeado', label: 'Rectángulo' },
  { id: 'ovalo', label: 'Óvalo' },
];

/** Separación entre los dos tubos del doble aro (cm). */
export const DOUBLE_GAP_CM = 2.5;
/** Radio de las esquinas del rectángulo (cm), como lo dobla el neón flex sin quebrarse. */
const RECT_CORNER_CM = 4;
/** Margen al borde del cartel (cm por cada 100 cm del lado menor, mínimo 2). */
const edgeMargin = (d: NeonDesign) => Math.max(2, Math.min(d.widthCm, d.heightCm) * 0.04);

const circle = (cx: number, cy: number, rx: number, ry = rx): Point[] => {
  const n = Math.max(72, Math.min(360, Math.round((2 * Math.PI * Math.max(rx, ry)) / 0.8)));
  const pts: Point[] = [];
  // Empieza abajo: ahí va la unión del tubo, donde menos se ve.
  for (let i = 0; i < n; i++) {
    const t = Math.PI / 2 + (i / n) * 2 * Math.PI;
    pts.push([cx + rx * Math.cos(t), cy + ry * Math.sin(t)]);
  }
  pts.push([pts[0][0], pts[0][1]]);
  return pts;
};

const roundedRect = (x: number, y: number, w: number, h: number, radius: number): Point[] => {
  const r = Math.max(0.5, Math.min(radius, w / 2, h / 2));
  const pts: Point[] = [];
  const arc = (cx: number, cy: number, a0: number) => {
    for (let k = 0; k <= 12; k++) {
      const t = a0 + (k / 12) * (Math.PI / 2);
      pts.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]);
    }
  };
  // En el sentido de las agujas del reloj (y hacia abajo), empezando a mitad del lado de abajo.
  pts.push([x + w / 2, y + h]);
  arc(x + r, y + h - r, Math.PI / 2);
  arc(x + r, y + r, Math.PI);
  arc(x + w - r, y + r, (3 * Math.PI) / 2);
  arc(x + w - r, y + h - r, 0);
  pts.push([x + w / 2, y + h]);
  return pts;
};

/** Distancia más larga del centro (cx, cy) a un punto del neón. */
const farthest = (design: NeonDesign, cx: number, cy: number): number => {
  let r = 0;
  for (const p of designPaths(design)) for (const [x, y] of p.points) r = Math.max(r, Math.hypot(x - cx, y - cy));
  return r;
};

/**
 * Tubos del marco. Alrededor del diseño, el aro pasa a `gapCm` del punto de neón más lejano; sin neón
 * (por ejemplo solo con la foto del acrílico) o con 'cartel', va al borde del cartel.
 */
export const frameStrokes = (
  design: NeonDesign,
  shape: FrameShape,
  fit: FrameFit,
  color: NeonColorId,
  gapCm: number,
  newId: () => string,
): NeonStroke[] => {
  const b = fit === 'diseno' ? designBounds(design) : null;
  const m = edgeMargin(design);
  const W = design.widthCm;
  const H = design.heightCm;
  const outer: Point[][] = [];
  if (shape === 'circulo' || shape === 'doble') {
    let cx = W / 2;
    let cy = H / 2;
    let r = Math.min(W, H) / 2 - m;
    if (b) {
      cx = (b.minX + b.maxX) / 2;
      cy = (b.minY + b.maxY) / 2;
      r = farthest(design, cx, cy) + gapCm;
    } else if (shape === 'doble') r -= DOUBLE_GAP_CM;
    outer.push(circle(cx, cy, r));
    if (shape === 'doble') outer.push(circle(cx, cy, r + DOUBLE_GAP_CM));
  } else if (shape === 'ovalo') {
    let [cx, cy, rx, ry] = [W / 2, H / 2, W / 2 - m, H / 2 - m];
    if (b) {
      cx = (b.minX + b.maxX) / 2;
      cy = (b.minY + b.maxY) / 2;
      // Un óvalo que pasa por las esquinas del recuadro (más el espacio): √2 veces cada semieje.
      rx = ((b.maxX - b.minX) / 2) * Math.SQRT2 + gapCm;
      ry = ((b.maxY - b.minY) / 2) * Math.SQRT2 + gapCm;
    }
    outer.push(circle(cx, cy, rx, ry));
  } else {
    let [x, y, w, h] = [m, m, W - 2 * m, H - 2 * m];
    if (b) [x, y, w, h] = [b.minX - gapCm, b.minY - gapCm, b.maxX - b.minX + 2 * gapCm, b.maxY - b.minY + 2 * gapCm];
    outer.push(roundedRect(x, y, w, h, RECT_CORNER_CM));
  }
  return outer.filter((pts) => pts.length > 3).map((points) => ({ id: newId(), color, points }));
};

/**
 * Agrega el marco. Si se sale del cartel y no hay foto del acrílico (que fija la medida), el cartel
 * crece y todo se corre para que quepa con margen.
 */
export const addFrame = (design: NeonDesign, strokes: NeonStroke[]): NeonDesign => {
  let next: NeonDesign = { ...design, strokes: [...design.strokes, ...strokes] };
  if (design.basePhoto) return next;
  const b = designBounds(next);
  if (!b) return next;
  const m = edgeMargin(design);
  if (b.minX >= m && b.minY >= m && b.maxX <= design.widthCm - m && b.maxY <= design.heightCm - m) return next;
  const widthCm = Math.min(300, Math.max(design.widthCm, Math.ceil(b.maxX - b.minX + 2 * m)));
  const heightCm = Math.min(300, Math.max(design.heightCm, Math.ceil(b.maxY - b.minY + 2 * m)));
  const dx = widthCm / 2 - (b.minX + b.maxX) / 2;
  const dy = heightCm / 2 - (b.minY + b.maxY) / 2;
  next = {
    ...next,
    widthCm,
    heightCm,
    strokes: next.strokes.map((s) => ({ ...s, points: s.points.map(([x, y]) => [x + dx, y + dy] as Point) })),
    texts: next.texts.map((t) => ({ ...t, x: t.x + dx, y: t.y + dy })),
    ...(next.icons ? { icons: next.icons.map((i) => ({ ...i, x: i.x + dx, y: i.y + dy })) } : {}),
  };
  return next;
};

export type Ring = { cx: number; cy: number; r: number; id: string };

/** Aros del diseño: trazos cerrados cuyos puntos están todos a casi la misma distancia del centro. */
export const findRings = (design: NeonDesign): Ring[] => {
  const rings: Ring[] = [];
  for (const s of design.strokes) {
    const pts = s.points;
    if (pts.length < 12) continue;
    const [a, z] = [pts[0], pts[pts.length - 1]];
    if (Math.hypot(a[0] - z[0], a[1] - z[1]) > 1) continue;
    const cx = pts.reduce((t, p) => t + p[0], 0) / pts.length;
    const cy = pts.reduce((t, p) => t + p[1], 0) / pts.length;
    const ds = pts.map((p) => Math.hypot(p[0] - cx, p[1] - cy));
    const r = ds.reduce((t, d) => t + d, 0) / ds.length;
    if (r < 3 || Math.max(...ds.map((d) => Math.abs(d - r))) > r * 0.06) continue;
    rings.push({ cx, cy, r, id: s.id });
  }
  return rings.sort((p, q) => q.r - p.r);
};

/**
 * El texto en arco siguiendo el aro por dentro: arriba (como "SPICE ON WHEELS") o abajo (como
 * "EST 2010"), centrado y a `gapCm` del tubo. Si no cabe en media vuelta, las letras se achican.
 */
export const fitTextToRing = (text: NeonText, ring: Ring, side: 'arriba' | 'abajo', gapCm = Math.max(1.2, text.sizeCm * 0.35)): NeonText => {
  let sizeCm = text.sizeCm;
  let radius = ring.r - gapCm - sizeCm / 2;
  // Que el texto no pase de unos 150° del aro: si es más largo, se achica.
  for (let k = 0; k < 6; k++) {
    radius = ring.r - gapCm - sizeCm / 2;
    const width = textWidth({ ...text, sizeCm });
    const maxWidth = radius * ((150 * Math.PI) / 180);
    if (width <= maxWidth || radius <= 0) break;
    sizeCm *= Math.max(0.5, maxWidth / width);
  }
  sizeCm = Math.max(1, Math.min(sizeCm, ring.r / (MIN_ARC_FACTOR + 1)));
  radius = Math.max(sizeCm * MIN_ARC_FACTOR, ring.r - gapCm - sizeCm / 2);
  const width = textWidth({ ...text, sizeCm });
  const half = sizeCm / 2;
  const x = ring.cx - width / 2;
  const y = side === 'arriba' ? ring.cy - radius - half : ring.cy + radius - half;
  return { ...text, sizeCm, x, y, arcCm: side === 'arriba' ? radius : -radius };
};

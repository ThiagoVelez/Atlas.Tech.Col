/**
 * Trazos de neón como vectores (curvas de Bézier con nodos y manijas, como en Illustrator):
 * el tubo se curva arrastrando la línea, se mueven los nodos y sus manijas, y se agregan o quitan
 * nodos. El trazo guarda sus nodos y también sus puntos (la curva muestreada), que es lo que usan
 * la vista 3D, los metros de neón y el PDF.
 */
import { simplify } from './geometry';
import type { NeonStroke, Point, VectorNode } from './types';

export type VPath = { nodes: VectorNode[]; closed: boolean };

const add = (a: Point, b: Point): Point => [a[0] + b[0], a[1] + b[1]];
const sub = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1]];
const mul = (a: Point, k: number): Point => [a[0] * k, a[1] * k];
const len = (a: Point) => Math.hypot(a[0], a[1]);
const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const lerp = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** Cuántos tramos tiene el camino (uno más si está cerrado). */
export const segmentCount = (path: VPath) => (path.closed ? path.nodes.length : path.nodes.length - 1);

/** Los cuatro puntos de control del tramo `seg`: nodo, su manija de salida, la de entrada del siguiente y el siguiente. */
export const segmentControls = (path: VPath, seg: number): [Point, Point, Point, Point] => {
  const a = path.nodes[seg];
  const b = path.nodes[(seg + 1) % path.nodes.length];
  return [a.p, a.o, b.i, b.p];
};

export const bezierPoint = ([p0, p1, p2, p3]: [Point, Point, Point, Point], t: number): Point => {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  return [a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]];
};

/** La curva como puntos, uno cada ~`stepCm` (cerrada: termina en el primer punto). */
export const sampleVPath = (path: VPath, stepCm = 0.4): Point[] => {
  const { nodes } = path;
  if (!nodes.length) return [];
  if (nodes.length === 1) return [[...nodes[0].p] as Point];
  const out: Point[] = [[...nodes[0].p] as Point];
  for (let s = 0; s < segmentCount(path); s++) {
    const c = segmentControls(path, s);
    // Largo aproximado: entre la cuerda y el contorno de los puntos de control.
    const net = distance(c[0], c[1]) + distance(c[1], c[2]) + distance(c[2], c[3]);
    const n = Math.max(1, Math.min(200, Math.ceil((net + distance(c[0], c[3])) / 2 / stepCm)));
    for (let k = 1; k <= n; k++) out.push(bezierPoint(c, k / n));
  }
  return out;
};

const isCorner = (prev: Point, p: Point, next: Point) => {
  const a = sub(p, prev);
  const b = sub(next, p);
  const la = len(a);
  const lb = len(b);
  if (la < 1e-9 || lb < 1e-9) return false;
  const cos = (a[0] * b[0] + a[1] * b[1]) / (la * lb);
  // Más de ~80° de giro: es una esquina (una punta de estrella, el vértice de una letra, la oreja del zorro).
  // Menos que eso es una curva cerrada (la cresta de una S) y se suaviza.
  return cos < 0.17;
};

/** Manijas suaves de un nodo a partir de sus vecinos (Catmull-Rom): la curva pasa por el nodo sin quiebre. */
const smoothHandles = (prev: Point | null, p: Point, next: Point | null): { i: Point; o: Point } => {
  const a = prev ?? p;
  const b = next ?? p;
  const tangent = mul(sub(b, a), 1 / 6);
  const tl = len(tangent);
  // Cada manija mide a lo sumo un 40 % de su tramo: con tramos desparejos (un tramo corto junto a una
  // esquina redondeada) la curva no se pasa del dibujo ni hace una colita. Misma dirección: sigue sin quiebre.
  const handle = (towards: Point | null, sign: 1 | -1): Point => {
    if (!towards || tl < 1e-9) return [...p] as Point;
    const max = distance(p, towards) * 0.4;
    return add(p, mul(tangent, (sign * Math.min(tl, max)) / tl));
  };
  return { i: handle(prev, -1), o: handle(next, 1) };
};

/**
 * Convierte los puntos de un trazo en un camino de pocos nodos con manijas: quita el temblor
 * (simplificación con `toleranceCm`), detecta las esquinas y suaviza el resto.
 */
export const fitVPath = (points: Point[], toleranceCm?: number): VPath => {
  if (points.length < 2) return { nodes: points.map((p) => ({ p: [...p] as Point, i: [...p] as Point, o: [...p] as Point })), closed: false };
  const closed = points.length > 3 && distance(points[0], points[points.length - 1]) < 0.05;
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const diag = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  const tol = toleranceCm ?? Math.max(0.15, Math.min(1.5, diag * 0.012));
  let key = simplify(points, tol);
  if (closed && key.length > 1 && distance(key[0], key[key.length - 1]) < 0.05) key = key.slice(0, -1);
  if (key.length < 2) key = [points[0], points[points.length - 1]];
  if (closed && key.length < 3) key = [points[0], points[Math.floor(points.length / 3)], points[Math.floor((2 * points.length) / 3)]];
  const n = key.length;
  const nodes: VectorNode[] = key.map((p, k) => {
    const prev = k > 0 ? key[k - 1] : closed ? key[n - 1] : null;
    const next = k < n - 1 ? key[k + 1] : closed ? key[0] : null;
    if (prev && next && isCorner(prev, p, next)) return { p: [...p] as Point, i: [...p] as Point, o: [...p] as Point, corner: true };
    return { p: [...p] as Point, ...smoothHandles(prev, p, next) };
  });
  return { nodes, closed };
};

/** Copia del camino (los nodos son objetos con arreglos: se copian para no tocar el original). */
const clone = (path: VPath): VPath => ({
  closed: path.closed,
  nodes: path.nodes.map((n) => ({ p: [...n.p] as Point, i: [...n.i] as Point, o: [...n.o] as Point, ...(n.corner ? { corner: true } : {}) })),
});

/** Mueve un nodo con sus dos manijas. */
export const moveNode = (path: VPath, index: number, to: Point): VPath => {
  const out = clone(path);
  const n = out.nodes[index];
  const d = sub(to, n.p);
  n.p = add(n.p, d);
  n.i = add(n.i, d);
  n.o = add(n.o, d);
  return out;
};

/**
 * Mueve una manija. En un nodo suave, la otra manija gira con ella (queda en línea, con su largo):
 * la curva sigue pasando sin quiebre. En una esquina, cada manija va por su lado.
 */
export const moveHandle = (path: VPath, index: number, which: 'i' | 'o', to: Point): VPath => {
  const out = clone(path);
  const n = out.nodes[index];
  n[which] = [...to] as Point;
  if (!n.corner) {
    const other = which === 'i' ? 'o' : 'i';
    const dir = sub(n.p, to);
    const l = len(dir);
    const keep = len(sub(n[other], n.p));
    if (l > 1e-9 && keep > 1e-9) n[other] = add(n.p, mul(dir, keep / l));
  }
  return out;
};

/**
 * Curva un tramo arrastrándolo desde el punto `t` (0 a 1) un `delta`: las dos manijas del tramo se
 * mueven para que ese punto de la curva siga al dedo (más la manija que está más cerca).
 * Arrastrando una recta en dos lugares, hacia lados opuestos, queda una S.
 */
export const bendSegment = (path: VPath, seg: number, t: number, delta: Point): VPath => {
  const out = clone(path);
  const tt = Math.min(0.97, Math.max(0.03, t));
  // Pesos de Inkscape: cerca de un extremo se mueve casi solo la manija de ese lado; en el medio, las dos.
  // Así un segundo arrastre en el otro lado del tramo no deshace el primero (y sale la S).
  const w =
    tt <= 1 / 6 ? 0 : tt <= 0.5 ? ((6 * tt - 1) / 2) ** 3 / 2 : tt <= 5 / 6 ? (1 - ((6 * (1 - tt) - 1) / 2) ** 3) / 2 + 0.5 : 1;
  const a = (1 - w) / (3 * tt * (1 - tt) ** 2);
  const b = w / (3 * tt * tt * (1 - tt));
  const n0 = out.nodes[seg];
  const n1 = out.nodes[(seg + 1) % out.nodes.length];
  n0.o = add(n0.o, mul(delta, a));
  n1.i = add(n1.i, mul(delta, b));
  // Un nodo suave mantiene su otra manija en línea, para que no se quiebre al curvar el tramo vecino.
  for (const [node, moved] of [[n0, 'o'], [n1, 'i']] as const) {
    if (node.corner) continue;
    const other = moved === 'o' ? 'i' : 'o';
    const dir = sub(node.p, node[moved]);
    const l = len(dir);
    const keep = len(sub(node[other], node.p));
    if (l > 1e-9 && keep > 1e-9) node[other] = add(node.p, mul(dir, keep / l));
  }
  return out;
};

/** Agrega un nodo en el punto `t` del tramo sin cambiar la forma (división de De Casteljau). */
export const splitSegment = (path: VPath, seg: number, t: number): { path: VPath; index: number } => {
  const out = clone(path);
  const [p0, p1, p2, p3] = segmentControls(out, seg);
  const a = lerp(p0, p1, t);
  const b = lerp(p1, p2, t);
  const c = lerp(p2, p3, t);
  const d = lerp(a, b, t);
  const e = lerp(b, c, t);
  const m = lerp(d, e, t);
  const n0 = out.nodes[seg];
  const nextIndex = (seg + 1) % out.nodes.length;
  const n1 = out.nodes[nextIndex];
  n0.o = a;
  n1.i = c;
  const node: VectorNode = { p: m, i: d, o: e };
  out.nodes.splice(seg + 1, 0, node);
  return { path: out, index: seg + 1 };
};

/** Quita un nodo (siempre quedan al menos 2, o 3 si el camino es cerrado). */
export const deleteNode = (path: VPath, index: number): VPath => {
  if (path.nodes.length <= (path.closed ? 3 : 2)) return path;
  const out = clone(path);
  out.nodes.splice(index, 1);
  return out;
};

/** Nodo suave (manijas en línea, calculadas con sus vecinos) o esquina (sin manijas: un quiebre). */
export const setNodeCorner = (path: VPath, index: number, corner: boolean): VPath => {
  const out = clone(path);
  const n = out.nodes[index];
  const count = out.nodes.length;
  if (corner) {
    n.i = [...n.p] as Point;
    n.o = [...n.p] as Point;
    n.corner = true;
  } else {
    const prev = index > 0 ? out.nodes[index - 1].p : out.closed ? out.nodes[count - 1].p : null;
    const next = index < count - 1 ? out.nodes[index + 1].p : out.closed ? out.nodes[0].p : null;
    Object.assign(n, smoothHandles(prev, n.p, next));
    delete n.corner;
  }
  return out;
};

/** El tramo y el punto de la curva más cercanos a `p`. */
export const nearestOnPath = (path: VPath, p: Point): { seg: number; t: number; point: Point; dist: number } | null => {
  let best: { seg: number; t: number; point: Point; dist: number } | null = null;
  for (let s = 0; s < segmentCount(path); s++) {
    const c = segmentControls(path, s);
    const steps = 32;
    for (let k = 0; k <= steps; k++) {
      const t = k / steps;
      const q = bezierPoint(c, t);
      const d = distance(p, q);
      if (!best || d < best.dist) best = { seg: s, t, point: q, dist: d };
    }
  }
  if (!best) return null;
  // Afina alrededor del mejor punto, cada vez en un intervalo más corto.
  const c = segmentControls(path, best.seg);
  let span = 1 / 32;
  for (let round = 0; round < 4; round++) {
    const center = best.t;
    for (let k = -8; k <= 8; k++) {
      const t = Math.min(1, Math.max(0, center + (k / 8) * span));
      const q = bezierPoint(c, t);
      const d = distance(p, q);
      if (d < best.dist) best = { ...best, t, point: q, dist: d };
    }
    span /= 6;
  }
  return best;
};

/** Paso de muestreo de las curvas (cm): suficiente para que el tubo se vea liso. */
export const VECTOR_STEP_CM = 0.4;

/** Trazo con sus nodos y los puntos de su curva al día. */
export const strokeFromVPath = (stroke: NeonStroke, path: VPath): NeonStroke => ({
  ...stroke,
  points: sampleVPath(path, VECTOR_STEP_CM),
  nodes: path.nodes,
  ...(path.closed ? { closed: true } : { closed: undefined }),
});

/**
 * El camino vectorial del trazo: sus nodos guardados si siguen al día con sus puntos (otra
 * herramienta pudo cambiar los puntos), o uno nuevo ajustado a los puntos.
 */
export const strokeVPath = (stroke: NeonStroke): VPath => {
  if (stroke.nodes && stroke.nodes.length >= 2) {
    const path: VPath = { nodes: stroke.nodes, closed: !!stroke.closed };
    const sampled = sampleVPath(path, VECTOR_STEP_CM);
    const pts = stroke.points;
    if (
      sampled.length === pts.length &&
      distance(sampled[0], pts[0]) < 1e-3 &&
      distance(sampled[sampled.length - 1], pts[pts.length - 1]) < 1e-3
    ) {
      return clone(path);
    }
  }
  return fitVPath(stroke.points);
};

/** Menos nodos: se vuelve a ajustar la curva con el doble de tolerancia (más simple y más lisa). */
export const simplifyVPath = (path: VPath): VPath => {
  const pts = sampleVPath(path, VECTOR_STEP_CM);
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const diag = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  const fitted = fitVPath(pts, Math.max(0.3, diag * 0.03));
  return fitted.nodes.length < path.nodes.length ? fitted : path;
};

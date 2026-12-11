/**
 * Convierte una foto o un logo en caminos de neón, en el navegador y sin servidor (lo mismo que se
 * haría con OpenCV en Python: escala de grises, umbral de Otsu y contornos o esqueleto).
 * - 'contorno': el borde de cada mancha (marching squares). Sirve para siluetas y logos rellenos.
 * - 'centro': la línea central de cada trazo (adelgazamiento de Zhang-Suen). Sirve para letras a mano,
 *   dibujos con marcador y logos de línea: sale un solo tubo por trazo, como se dobla el neón flex.
 * Las coordenadas salen en píxeles de la imagen reducida (x a la derecha, y hacia abajo).
 */
import { pathLength, simplify } from './geometry';
import type { Point } from './types';

export type TraceMode = 'contorno' | 'centro';

/** Máscara binaria: 1 = tinta (lo que se vuelve neón). */
export type Mask = { width: number; height: number; data: Uint8Array };

/** Luminancia (0–255) de una imagen RGBA; lo transparente cuenta como fondo blanco. */
export const toGray = (rgba: Uint8ClampedArray | Uint8Array, width: number, height: number): Uint8Array => {
  const out = new Uint8Array(width * height);
  for (let i = 0; i < out.length; i++) {
    const a = rgba[i * 4 + 3] / 255;
    const lum = 0.299 * rgba[i * 4] + 0.587 * rgba[i * 4 + 1] + 0.114 * rgba[i * 4 + 2];
    out[i] = Math.round(lum * a + 255 * (1 - a));
  }
  return out;
};

/** Umbral de Otsu: el valor que mejor separa tinta y fondo. */
export const otsuThreshold = (gray: Uint8Array): number => {
  const hist = new Array<number>(256).fill(0);
  for (const v of gray) hist[v]++;
  const total = gray.length;
  let sum = 0;
  for (let i = 0; i < 256; i++) sum += i * hist[i];
  let sumB = 0;
  let wB = 0;
  let best = 0;
  let threshold = 128;
  for (let t = 0; t < 256; t++) {
    wB += hist[t];
    if (!wB) continue;
    const wF = total - wB;
    if (!wF) break;
    sumB += t * hist[t];
    const mB = sumB / wB;
    const mF = (sum - sumB) / wF;
    const between = wB * wF * (mB - mF) ** 2;
    if (between > best) [best, threshold] = [between, t];
  }
  return threshold;
};

/**
 * Máscara de tinta: lo oscuro sobre fondo claro. Si la tinta ocupa más de la mitad, se supone fondo
 * oscuro y se invierte (salvo que `invert` diga otra cosa explícitamente).
 */
export const toMask = (gray: Uint8Array, width: number, height: number, opts: { threshold?: number; invert?: boolean } = {}): Mask => {
  const t = opts.threshold ?? otsuThreshold(gray);
  const data = new Uint8Array(width * height);
  let ink = 0;
  for (let i = 0; i < data.length; i++) {
    data[i] = gray[i] <= t ? 1 : 0;
    ink += data[i];
  }
  const flip = opts.invert ?? ink > data.length / 2;
  if (flip) for (let i = 0; i < data.length; i++) data[i] ^= 1;
  return { width, height, data };
};

// ── Contornos (marching squares) ────────────────────────────────────────────

type Edge = 0 | 1 | 2 | 3; // arriba, derecha, abajo, izquierda
const SEGMENTS: Edge[][][] = [
  [], [[3, 2]], [[2, 1]], [[3, 1]], [[0, 1]], [[3, 0], [2, 1]], [[0, 2]], [[3, 0]],
  [[3, 0]], [[0, 2]], [[0, 1], [3, 2]], [[0, 1]], [[3, 1]], [[2, 1]], [[3, 2]], [],
];
const edgePoint = (x: number, y: number, e: Edge): Point =>
  e === 0 ? [x + 0.5, y] : e === 1 ? [x + 1, y + 0.5] : e === 2 ? [x + 0.5, y + 1] : [x, y + 0.5];

/** Bordes de las manchas de la máscara como caminos cerrados (en centros de píxel). */
export const traceContours = (mask: Mask): Point[][] => {
  const { width: w, height: h, data } = mask;
  // Con un borde de fondo alrededor, todos los contornos cierran.
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : data[y * w + x]);
  const key = (p: Point) => `${p[0] * 2},${p[1] * 2}`;
  const segs: [Point, Point][] = [];
  for (let y = -1; y < h; y++) {
    for (let x = -1; x < w; x++) {
      const c = at(x, y) * 8 + at(x + 1, y) * 4 + at(x + 1, y + 1) * 2 + at(x, y + 1);
      for (const [a, b] of SEGMENTS[c]) segs.push([edgePoint(x + 0.5, y + 0.5, a), edgePoint(x + 0.5, y + 0.5, b)]);
    }
  }
  const byPoint = new Map<string, number[]>();
  segs.forEach(([a, b], i) => {
    for (const p of [a, b]) {
      const k = key(p);
      const list = byPoint.get(k);
      if (list) list.push(i);
      else byPoint.set(k, [i]);
    }
  });
  const used = new Uint8Array(segs.length);
  const paths: Point[][] = [];
  for (let i = 0; i < segs.length; i++) {
    if (used[i]) continue;
    used[i] = 1;
    const path: Point[] = [segs[i][0], segs[i][1]];
    let tail = segs[i][1];
    for (;;) {
      const next = (byPoint.get(key(tail)) ?? []).find((j) => !used[j]);
      if (next === undefined) break;
      used[next] = 1;
      const [a, b] = segs[next];
      tail = key(a) === key(tail) ? b : a;
      path.push(tail);
    }
    paths.push(path);
  }
  return paths;
};

// ── Línea central (Zhang-Suen) ──────────────────────────────────────────────

/** Adelgaza la máscara hasta dejar trazos de un píxel de ancho. */
export const thin = (mask: Mask): Mask => {
  const { width: w, height: h } = mask;
  const d = Uint8Array.from(mask.data);
  const px = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[y * w + x]);
  let changed = true;
  const remove: number[] = [];
  while (changed) {
    changed = false;
    for (let step = 0; step < 2; step++) {
      remove.length = 0;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (!d[y * w + x]) continue;
          const n = [px(x, y - 1), px(x + 1, y - 1), px(x + 1, y), px(x + 1, y + 1), px(x, y + 1), px(x - 1, y + 1), px(x - 1, y), px(x - 1, y - 1)];
          const b = n.reduce((s, v) => s + v, 0);
          if (b < 2 || b > 6) continue;
          let a = 0;
          for (let k = 0; k < 8; k++) if (!n[k] && n[(k + 1) % 8]) a++;
          if (a !== 1) continue;
          if (step === 0 ? n[0] * n[2] * n[4] || n[2] * n[4] * n[6] : n[0] * n[2] * n[6] || n[0] * n[4] * n[6]) continue;
          remove.push(y * w + x);
        }
      }
      for (const i of remove) d[i] = 0;
      if (remove.length) changed = true;
    }
  }
  return { width: w, height: h, data: d };
};

const NEIGHBORS: Point[] = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];

/** Recorre un esqueleto de un píxel de ancho: un camino por tramo entre puntas y cruces, y los anillos. */
export const traceSkeleton = (skel: Mask): Point[][] => {
  const { width: w, height: h, data } = skel;
  const on = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && data[y * w + x] === 1;
  const neighbors = (x: number, y: number): Point[] => NEIGHBORS.map(([dx, dy]) => [x + dx, y + dy] as Point).filter(([nx, ny]) => on(nx, ny));
  const edgeKey = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);
  const visited = new Set<string>();
  const idx = (x: number, y: number) => y * w + x;
  const paths: Point[][] = [];
  const walk = (sx: number, sy: number, nx: number, ny: number) => {
    const path: Point[] = [[sx + 0.5, sy + 0.5]];
    let [px, py, cx, cy] = [sx, sy, nx, ny];
    visited.add(edgeKey(idx(px, py), idx(cx, cy)));
    for (;;) {
      path.push([cx + 0.5, cy + 0.5]);
      const next = neighbors(cx, cy).filter(([qx, qy]) => !(qx === px && qy === py) && !visited.has(edgeKey(idx(cx, cy), idx(qx, qy))));
      // Se sigue solo por píxeles de paso (dos vecinos); en un cruce o una punta el tramo termina.
      if (neighbors(cx, cy).length !== 2 || next.length !== 1) break;
      const [qx, qy] = next[0];
      visited.add(edgeKey(idx(cx, cy), idx(qx, qy)));
      [px, py, cx, cy] = [cx, cy, qx, qy];
    }
    paths.push(path);
  };
  // Primero desde las puntas y los cruces; después, los anillos que quedan sueltos.
  for (const pass of ['nodos', 'anillos'] as const) {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (!on(x, y)) continue;
        const ns = neighbors(x, y);
        if (pass === 'nodos' && ns.length === 2) continue;
        for (const [qx, qy] of ns) if (!visited.has(edgeKey(idx(x, y), idx(qx, qy)))) walk(x, y, qx, qy);
      }
    }
  }
  return paths;
};

/**
 * Une caminos cuyas puntas quedan a menos de `tol` (los esqueletos se cortan en cada escalón de un
 * píxel): así una letra o un dibujo sale en pocos tubos largos.
 */
export const joinNear = (paths: Point[][], tol: number): Point[][] => {
  const list = paths.map((p) => [...p]);
  const close = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]) <= tol;
  let merged = true;
  while (merged) {
    merged = false;
    for (let i = 0; i < list.length && !merged; i++) {
      for (let j = i + 1; j < list.length && !merged; j++) {
        const [a, b] = [list[i], list[j]];
        let joined: Point[] | null = null;
        if (close(a[a.length - 1], b[0])) joined = [...a, ...b.slice(1)];
        else if (close(a[a.length - 1], b[b.length - 1])) joined = [...a, ...b.slice(0, -1).reverse()];
        else if (close(a[0], b[b.length - 1])) joined = [...b, ...a.slice(1)];
        else if (close(a[0], b[0])) joined = [...[...b].reverse(), ...a.slice(1)];
        if (joined) {
          list[i] = joined;
          list.splice(j, 1);
          merged = true;
        }
      }
    }
  }
  return list;
};

// ── De la imagen a los caminos ──────────────────────────────────────────────

export type TraceOptions = { mode: TraceMode; invert?: boolean; threshold?: number; maxPaths?: number };

/**
 * Caminos de neón de una imagen RGBA (ya reducida): simplificados, sin pedacitos sueltos y, como
 * mucho, los `maxPaths` más largos.
 */
export const traceImage = (rgba: Uint8ClampedArray | Uint8Array, width: number, height: number, opts: TraceOptions): Point[][] => {
  const gray = toGray(rgba, width, height);
  const mask = toMask(gray, width, height, { threshold: opts.threshold, invert: opts.invert });
  const raw = opts.mode === 'centro' ? joinNear(traceSkeleton(thin(mask)), 1.5) : traceContours(mask);
  const size = Math.max(width, height);
  const minLen = size * (opts.mode === 'centro' ? 0.03 : 0.04);
  return raw
    .map((p) => simplify(p, 0.8))
    .filter((p) => p.length >= 2 && pathLength(p) >= minLen)
    .sort((a, b) => pathLength(b) - pathLength(a))
    .slice(0, opts.maxPaths ?? 60);
};

export type Box = { x: number; y: number; w: number; h: number };

/** Recuadro que contiene los caminos (null sin caminos). */
export const pathsBox = (paths: Point[][]): Box | null => {
  const pts = paths.flat();
  if (!pts.length) return null;
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const [minX, minY] = [Math.min(...xs), Math.min(...ys)];
  return { x: minX, y: minY, w: Math.max(...xs) - minX, h: Math.max(...ys) - minY };
};

/** Escala y centra los caminos dentro de `box` sin deformarlos. */
export const fitPaths = (paths: Point[][], box: Box): Point[][] => {
  const b = pathsBox(paths);
  if (!b) return [];
  const k = Math.min(box.w / Math.max(1e-6, b.w), box.h / Math.max(1e-6, b.h));
  const ox = box.x + (box.w - b.w * k) / 2;
  const oy = box.y + (box.h - b.h * k) / 2;
  return paths.map((p) => p.map(([x, y]) => [ox + (x - b.x) * k, oy + (y - b.y) * k] as Point));
};

// ── Contorno exterior: neón alrededor de un logo ────────────────────────────

/**
 * Máscara de lo que es dibujo: si la imagen tiene transparencia, lo opaco; si no, la tinta (Otsu).
 */
export const shapeMask = (rgba: Uint8ClampedArray | Uint8Array, width: number, height: number): Mask => {
  let clear = 0;
  for (let i = 3; i < rgba.length; i += 4) if (rgba[i] < 128) clear++;
  if (clear > width * height * 0.02) {
    const data = new Uint8Array(width * height);
    for (let i = 0; i < data.length; i++) data[i] = rgba[i * 4 + 3] >= 128 ? 1 : 0;
    return { width, height, data };
  }
  return toMask(toGray(rgba, width, height), width, height);
};

/** Distancia (en píxeles, aproximada con chaflán 3-4) de cada píxel al píxel de dibujo más cercano. */
export const distanceToInk = (mask: Mask): Float32Array => {
  const { width: w, height: h, data } = mask;
  const d = new Float32Array(w * h);
  for (let i = 0; i < d.length; i++) d[i] = data[i] ? 0 : 1e9;
  const relax = (x: number, y: number, dx: number, dy: number, cost: number) => {
    const nx = x + dx;
    const ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= w || ny >= h) return;
    const c = d[ny * w + nx] + cost;
    if (c < d[y * w + x]) d[y * w + x] = c;
  };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      relax(x, y, -1, 0, 3);
      relax(x, y, 0, -1, 3);
      relax(x, y, -1, -1, 4);
      relax(x, y, 1, -1, 4);
    }
  for (let y = h - 1; y >= 0; y--)
    for (let x = w - 1; x >= 0; x--) {
      relax(x, y, 1, 0, 3);
      relax(x, y, 0, 1, 3);
      relax(x, y, 1, 1, 4);
      relax(x, y, -1, 1, 4);
    }
  for (let i = 0; i < d.length; i++) d[i] /= 3;
  return d;
};

/**
 * El borde exterior del dibujo, separado `marginPx` hacia afuera (como el neón que rodea un escudo o
 * un logo). Devuelve un solo camino cerrado en píxeles de la imagen (puede salirse de ella si el
 * margen es grande), o null si no hay dibujo.
 */
export const outerOutline = (mask: Mask, marginPx: number, roundPx = 0): Point[] | null => {
  const pad = Math.ceil(marginPx + roundPx) + 2;
  const w = mask.width + pad * 2;
  const h = mask.height + pad * 2;
  const padded = new Uint8Array(w * h);
  for (let y = 0; y < mask.height; y++) for (let x = 0; x < mask.width; x++) padded[(y + pad) * w + x + pad] = mask.data[y * mask.width + x];
  const base: Mask = { width: w, height: h, data: padded };
  const reach = marginPx + roundPx;
  let grown: Mask = base;
  if (reach > 0) {
    const dist = distanceToInk(base);
    const data = new Uint8Array(w * h);
    for (let i = 0; i < data.length; i++) data[i] = dist[i] <= reach ? 1 : 0;
    grown = { width: w, height: h, data };
  }
  // Cierre: se crece de más y se encoge lo mismo. Los entrantes (escalones, almenas) quedan con una curva
  // amplia de radio roundPx, como dobla el neón flex, y el contorno nunca se mete en el dibujo.
  if (roundPx > 0) {
    const outside: Mask = { width: w, height: h, data: grown.data.map((v) => (v ? 0 : 1)) };
    const toOutside = distanceToInk(outside);
    const data = new Uint8Array(w * h);
    for (let i = 0; i < data.length; i++) data[i] = grown.data[i] && toOutside[i] > roundPx ? 1 : 0;
    // Lo que el cierre recortara del margen pedido se devuelve: el tubo queda a la separación elegida.
    const dist = distanceToInk(base);
    for (let i = 0; i < data.length; i++) if (dist[i] <= marginPx) data[i] = 1;
    grown = { width: w, height: h, data };
  }
  const contours = traceContours(grown);
  if (!contours.length) return null;
  // El de afuera es el que encierra el recuadro más grande.
  const area = (p: Point[]) => {
    const b = pathsBox([p])!;
    return b.w * b.h;
  };
  const outer = contours.reduce((a, b) => (area(b) > area(a) ? b : a));
  return simplify(outer, 0.6).map(([x, y]) => [x - pad, y - pad] as Point);
};

/**
 * Quita el fondo liso de un logo (el color de las esquinas, por ejemplo blanco): lo que se conecta
 * con el borde de la imagen y se parece a ese color queda transparente. Devuelve una copia RGBA.
 */
export const removeBackground = (rgba: Uint8ClampedArray, width: number, height: number, tolerance = 40): Uint8ClampedArray => {
  const out = new Uint8ClampedArray(rgba);
  const corners = [0, width - 1, (height - 1) * width, height * width - 1];
  const bg = [0, 1, 2].map((c) => corners.reduce((s, i) => s + rgba[i * 4 + c], 0) / corners.length);
  const near = (i: number) => Math.abs(rgba[i * 4] - bg[0]) + Math.abs(rgba[i * 4 + 1] - bg[1]) + Math.abs(rgba[i * 4 + 2] - bg[2]) <= tolerance * 3;
  const seen = new Uint8Array(width * height);
  const stack: number[] = [];
  for (let x = 0; x < width; x++) stack.push(x, (height - 1) * width + x);
  for (let y = 0; y < height; y++) stack.push(y * width, y * width + width - 1);
  while (stack.length) {
    const i = stack.pop()!;
    if (seen[i] || !near(i)) continue;
    seen[i] = 1;
    out[i * 4 + 3] = 0;
    const x = i % width;
    const y = (i - x) / width;
    if (x > 0) stack.push(i - 1);
    if (x < width - 1) stack.push(i + 1);
    if (y > 0) stack.push(i - width);
    if (y < height - 1) stack.push(i + width);
  }
  return out;
};

/**
 * Apertura: quita del dibujo las partes más delgadas que 2·r píxeles (rayitas, restos del fondo pegados al
 * borde) sin cambiar el resto de la figura.
 */
export const openMask = (mask: Mask, r: number): Mask => {
  if (r <= 0) return mask;
  const { width: w, height: h } = mask;
  const outside: Mask = { width: w, height: h, data: mask.data.map((v) => (v ? 0 : 1)) };
  const toOutside = distanceToInk(outside);
  const core: Mask = { width: w, height: h, data: mask.data.map((v, i) => (v && toOutside[i] > r ? 1 : 0)) };
  const toCore = distanceToInk(core);
  return { width: w, height: h, data: mask.data.map((v, i) => (v && toCore[i] <= r ? 1 : 0)) };
};

/**
 * Zona de la foto que se toca: los píxeles conectados al punto (sx, sy) con un color parecido al de
 * ese punto (por ejemplo un pepperoni o un champiñón de la pizza). `tolerance` es la diferencia media
 * por canal (0 a 255) que todavía cuenta como el mismo color. Lo transparente nunca entra.
 */
export const regionMask = (rgba: Uint8ClampedArray | Uint8Array, width: number, height: number, sx: number, sy: number, tolerance: number): Mask => {
  const data = new Uint8Array(width * height);
  const x0 = Math.min(width - 1, Math.max(0, Math.round(sx)));
  const y0 = Math.min(height - 1, Math.max(0, Math.round(sy)));
  if (rgba[(y0 * width + x0) * 4 + 3] < 128) return { width, height, data };
  // Color de la semilla: promedio de 5 x 5 píxeles, para no caer en un brillo o una mota.
  const seed = [0, 0, 0];
  let count = 0;
  for (let dy = -2; dy <= 2; dy++)
    for (let dx = -2; dx <= 2; dx++) {
      const x = x0 + dx;
      const y = y0 + dy;
      if (x < 0 || y < 0 || x >= width || y >= height) continue;
      const i = (y * width + x) * 4;
      if (rgba[i + 3] < 128) continue;
      for (let c = 0; c < 3; c++) seed[c] += rgba[i + c];
      count++;
    }
  for (let c = 0; c < 3; c++) seed[c] /= Math.max(1, count);
  const limit = tolerance * 3;
  // Distancia de color: la luz cuenta una vez y el tono 2,5 veces. Así un magenta oscuro no se confunde
  // con un gris del mismo brillo, y las sombras o brillos sobre un mismo color siguen siendo esa zona.
  const luma = (r: number, g: number, b: number) => 0.299 * r + 0.587 * g + 0.114 * b;
  const seedY = luma(seed[0], seed[1], seed[2]);
  const scb = seed[2] - seedY;
  const scr = seed[0] - seedY;
  const near = (p: number) => {
    if (rgba[p * 4 + 3] < 128) return false;
    const y = luma(rgba[p * 4], rgba[p * 4 + 1], rgba[p * 4 + 2]);
    return Math.abs(y - seedY) + 2.5 * (Math.abs(rgba[p * 4 + 2] - y - scb) + Math.abs(rgba[p * 4] - y - scr)) <= limit;
  };
  const stack = [y0 * width + x0];
  while (stack.length) {
    const i = stack.pop()!;
    if (data[i] || !near(i)) continue;
    data[i] = 1;
    const x = i % width;
    if (x > 0) stack.push(i - 1);
    if (x < width - 1) stack.push(i + 1);
    if (i >= width) stack.push(i - width);
    if (i < width * (height - 1)) stack.push(i + width);
  }
  return { width, height, data };
};

/** Cuántos píxeles de la máscara son dibujo. */
export const maskArea = (mask: Mask): number => {
  let n = 0;
  for (let i = 0; i < mask.data.length; i++) n += mask.data[i];
  return n;
};

/** ¿La máscara toca el borde de la imagen? (una zona así es fondo, no un detalle del dibujo). */
export const touchesBorder = (mask: Mask): boolean => {
  const { width: w, height: h, data } = mask;
  for (let x = 0; x < w; x++) if (data[x] || data[(h - 1) * w + x]) return true;
  for (let y = 0; y < h; y++) if (data[y * w] || data[y * w + w - 1]) return true;
  return false;
};

/** Cuántos lados de la imagen (0 a 4) toca la máscara. */
export const borderSides = (mask: Mask): number => {
  const { width: w, height: h, data } = mask;
  let top = false, bottom = false, left = false, right = false;
  for (let x = 0; x < w; x++) {
    if (data[x]) top = true;
    if (data[(h - 1) * w + x]) bottom = true;
  }
  for (let y = 0; y < h; y++) {
    if (data[y * w]) left = true;
    if (data[y * w + w - 1]) right = true;
  }
  return +top + +bottom + +left + +right;
};

/**
 * ¿Es fondo (la tela, la pared) y no un detalle del dibujo? El fondo toca dos o más lados de la foto,
 * o uno solo pero ocupando mucho. Una letra o un ícono que la foto corta por un lado sí se calca.
 */
export const looksLikeBackground = (mask: Mask, area = maskArea(mask)): boolean => {
  const sides = borderSides(mask);
  return sides >= 2 || (sides === 1 && area > mask.width * mask.height * 0.15);
};

/**
 * Alisa una máscara (promedio de (2r+1)² píxeles dos veces y corte a la mitad): quita la textura de un
 * bordado o de una foto (bordes dentados, puntitos, poros) sin mover el contorno.
 */
export const smoothMask = (mask: Mask, r: number): Mask => {
  const { width: w, height: h } = mask;
  const rad = Math.max(1, Math.round(r));
  let cur = Float32Array.from(mask.data);
  const blur = (src: Float32Array, horizontal: boolean) => {
    const out = new Float32Array(w * h);
    const n = rad * 2 + 1;
    for (let a = 0; a < (horizontal ? h : w); a++) {
      let sum = 0;
      const at = (b: number) => {
        const c = Math.min((horizontal ? w : h) - 1, Math.max(0, b));
        return horizontal ? src[a * w + c] : src[c * w + a];
      };
      for (let b = -rad; b <= rad; b++) sum += at(b);
      for (let b = 0; b < (horizontal ? w : h); b++) {
        if (horizontal) out[a * w + b] = sum / n;
        else out[b * w + a] = sum / n;
        sum += at(b + rad + 1) - at(b - rad);
      }
    }
    return out;
  };
  for (let k = 0; k < 2; k++) cur = blur(blur(cur, true), false);
  return { width: w, height: h, data: Uint8Array.from(cur, (v) => (v >= 0.5 ? 1 : 0)) };
};

/** Rellena los huecos de la máscara más chicos que `maxArea` píxeles (los poros del bordado, no el ojo de la "a"). */
export const fillSmallHoles = (mask: Mask, maxArea: number): Mask => {
  const { width: w, height: h } = mask;
  const data = Uint8Array.from(mask.data);
  const seen = new Uint8Array(w * h);
  for (let s = 0; s < w * h; s++) {
    if (data[s] || seen[s]) continue;
    const comp: number[] = [];
    let border = false;
    const stack = [s];
    seen[s] = 1;
    while (stack.length) {
      const i = stack.pop()!;
      comp.push(i);
      const x = i % w;
      const y = (i - x) / w;
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) border = true;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1]) {
        if (j >= 0 && !data[j] && !seen[j]) {
          seen[j] = 1;
          stack.push(j);
        }
      }
    }
    if (!border && comp.length <= maxArea) for (const i of comp) data[i] = 1;
  }
  return { width: w, height: h, data };
};

/**
 * Líneas centrales de una zona delgada (en píxeles): la zona se alisa, se le rellenan los poros, se
 * adelgaza y se quitan las ramitas de las puntas. `thickPx` es el grosor de la zona.
 */
export const centerLines = (mask: Mask, thickPx: number): Point[][] => {
  const clean = smoothMask(fillSmallHoles(mask, Math.max(4, (thickPx * 0.9) ** 2)), Math.max(1, thickPx / 5));
  const raw = joinNear(traceSkeleton(thin(clean)), Math.max(1.5, thickPx * 0.35));
  const longest = Math.max(0, ...raw.map(pathLength));
  return raw.filter((p) => pathLength(p) >= Math.max(thickPx * 1.3, longest * 0.15)).map((p) => simplify(p, 0.6));
};

/**
 * Los huecos cerrados del dibujo (lo que no es dibujo y no llega al borde de la imagen), cada uno en
 * su propia máscara, de mayor a menor. Se ignoran los de menos de `minArea` píxeles.
 */
export const innerHoles = (mask: Mask, minArea: number): Mask[] => {
  const { width: w, height: h, data } = mask;
  const label = new Int32Array(w * h);
  const holes: { area: number; pixels: number[] }[] = [];
  const stack: number[] = [];
  let next = 1;
  for (let start = 0; start < w * h; start++) {
    if (data[start] || label[start]) continue;
    const pixels: number[] = [];
    let border = false;
    label[start] = next;
    stack.push(start);
    while (stack.length) {
      const i = stack.pop()!;
      pixels.push(i);
      const x = i % w;
      const y = (i - x) / w;
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) border = true;
      const near = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1];
      for (const j of near) {
        if (j < 0 || data[j] || label[j]) continue;
        label[j] = next;
        stack.push(j);
      }
    }
    next++;
    if (!border && pixels.length >= minArea) holes.push({ area: pixels.length, pixels });
  }
  return holes
    .sort((a, b) => b.area - a.area)
    .map(({ pixels }) => {
      const out = new Uint8Array(w * h);
      for (const i of pixels) out[i] = 1;
      return { width: w, height: h, data: out };
    });
};

/** La máscara encogida `r` píxeles (lo que está a más de `r` de su borde). */
export const shrinkMask = (mask: Mask, r: number): Mask => {
  if (r <= 0) return mask;
  const outside: Mask = { width: mask.width, height: mask.height, data: mask.data.map((v) => (v ? 0 : 1)) };
  const toOutside = distanceToInk(outside);
  return { width: mask.width, height: mask.height, data: mask.data.map((v, i) => (v && toOutside[i] > r ? 1 : 0)) };
};

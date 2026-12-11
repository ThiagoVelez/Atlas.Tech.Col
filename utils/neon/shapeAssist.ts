/**
 * Asistente de trazo de Neón Studio 3D: corrige el pulso de lo que se dibuja a mano, como lo haría quien
 * dobla el neón flex con cuidado.
 * - Una línea casi recta queda recta y, si va casi horizontal, vertical o a 45°, exactamente así.
 * - Un círculo o un óvalo a mano alzada queda perfecto.
 * - Una figura con esquinas (cuadrado, triángulo, una L) queda con lados rectos y esquinas suaves.
 * - Una curva queda como un arco parejo, o suavizada si no es un arco.
 * - Si el trazo empieza o termina donde acaba otro del mismo color, se unen en un solo tubo y la esquina
 *   se suaviza; si es de otro color, solo se acerca hasta tocarlo.
 * Todo en centímetros. Funciones puras, sin React.
 */
import { roundCorners } from './curves';
import { smoothPath } from './geometry';
import type { NeonColorId, NeonStroke, Point } from './types';

/** Radio mínimo con que dobla el neón flex en una esquina. */
export const CORNER_RADIUS_CM = 1.5;
/** Radio máximo de una esquina suavizada (cm). */
const MAX_CORNER_CM = 8;
/**
 * Radio de la esquina entre dos tramos rectos: el 15 % del más corto (como las esquinas de un ícono de app),
 * al menos 1,5 cm (lo mínimo que dobla el neón flex) y como mucho 8 cm.
 */
export const cornerRadius = (a: number, b: number): number => Math.min(MAX_CORNER_CM, Math.max(CORNER_RADIUS_CM, Math.min(a, b) * 0.15));
/** Radio para todas las esquinas de un polígono, según su lado más corto. */
const polygonRadius = (v: Point[]): number => {
  let min = Infinity;
  for (let i = 1; i < v.length; i++) min = Math.min(min, dist(v[i - 1], v[i]));
  return Number.isFinite(min) ? cornerRadius(min, min) : CORNER_RADIUS_CM;
};
const SNAP_DEG = 8;

export type ShapeKind = 'recta' | 'esquinas' | 'circulo' | 'ovalo' | 'arco' | 'curva';

export type Recognized = {
  kind: ShapeKind;
  /** Puntos finales del tubo (las esquinas ya redondeadas). */
  points: Point[];
  /** Vértices antes de redondear (recta y figuras con esquinas): sirven para unir con otro trazo. */
  vertices?: Point[];
  closed: boolean;
  /** Qué se corrigió, para mostrarlo: "Recta vertical", "Círculo perfecto"... */
  label: string;
};

const dist = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const pathLen = (pts: Point[]) => pts.reduce((s, p, i) => (i ? s + dist(pts[i - 1], p) : 0), 0);

/** Quita puntos repetidos o casi encima del anterior (el mouse quieto manda muchos). */
const clean = (pts: Point[], min = 0.15): Point[] => {
  const out: Point[] = [];
  for (const p of pts) if (!out.length || dist(out[out.length - 1], p) >= min) out.push([p[0], p[1]]);
  if (pts.length && out.length && dist(out[out.length - 1], pts[pts.length - 1]) > 1e-9) out.push([...pts[pts.length - 1]] as Point);
  return out;
};

const segDist = (p: Point, a: Point, b: Point) => {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0;
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
};

/** Ramer–Douglas–Peucker: los puntos donde el trazo cambia de dirección. */
const rdp = (pts: Point[], tol: number): Point[] => {
  if (pts.length < 3) return pts.slice();
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack: [number, number][] = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    let worst = -1;
    let at = -1;
    for (let i = a + 1; i < b; i++) {
      const d = segDist(pts[i], pts[a], pts[b]);
      if (d > worst) [worst, at] = [d, i];
    }
    if (worst > tol && at > 0) {
      keep[at] = 1;
      stack.push([a, at], [at, b]);
    }
  }
  return pts.filter((_, i) => keep[i]);
};

/** Ángulo (en grados) llevado a 0°, 45°, 90°... si está a menos de SNAP_DEG; si no, el mismo. */
const snapAngle = (deg: number): { deg: number; snapped: boolean } => {
  const near = Math.round(deg / 45) * 45;
  return Math.abs(deg - near) <= SNAP_DEG ? { deg: near, snapped: true } : { deg, snapped: false };
};

const dirOf = (a: Point, b: Point) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;

/** Circunferencia que mejor pasa por los puntos (mínimos cuadrados de Kåsa) y su error medio relativo. */
export const fitCircle = (pts: Point[]): { c: Point; r: number; err: number } | null => {
  const n = pts.length;
  if (n < 3) return null;
  const mx = pts.reduce((s, p) => s + p[0], 0) / n;
  const my = pts.reduce((s, p) => s + p[1], 0) / n;
  let suu = 0, svv = 0, suv = 0, suuu = 0, svvv = 0, suvv = 0, svuu = 0;
  for (const [x, y] of pts) {
    const u = x - mx;
    const v = y - my;
    suu += u * u;
    svv += v * v;
    suv += u * v;
    suuu += u * u * u;
    svvv += v * v * v;
    suvv += u * v * v;
    svuu += v * u * u;
  }
  const det = suu * svv - suv * suv;
  if (Math.abs(det) < 1e-9) return null;
  const b1 = (suuu + suvv) / 2;
  const b2 = (svvv + svuu) / 2;
  const uc = (b1 * svv - b2 * suv) / det;
  const vc = (suu * b2 - suv * b1) / det;
  const c: Point = [uc + mx, vc + my];
  const r = Math.sqrt(uc * uc + vc * vc + (suu + svv) / n);
  const err = Math.sqrt(pts.reduce((s, p) => s + (dist(p, c) - r) ** 2, 0) / n) / r;
  return { c, r, err };
};

/** Cuánto ángulo recorre el trazo alrededor de un centro (en grados, con signo). */
const sweep = (pts: Point[], c: Point) => {
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    let d = Math.atan2(pts[i][1] - c[1], pts[i][0] - c[0]) - Math.atan2(pts[i - 1][1] - c[1], pts[i - 1][0] - c[0]);
    if (d > Math.PI) d -= 2 * Math.PI;
    if (d < -Math.PI) d += 2 * Math.PI;
    total += d;
  }
  return (total * 180) / Math.PI;
};

const circlePoints = (c: Point, rx: number, ry: number, from = 0, span = 360): Point[] => {
  const n = Math.max(24, Math.ceil((Math.abs(span) / 360) * Math.max(48, Math.PI * (rx + ry) * 1.2)));
  const out: Point[] = [];
  for (let i = 0; i <= n; i++) {
    const a = ((from + (span * i) / n) * Math.PI) / 180;
    out.push([c[0] + rx * Math.cos(a), c[1] + ry * Math.sin(a)]);
  }
  if (Math.abs(span) >= 360) out[out.length - 1] = [...out[0]] as Point;
  return out;
};

const intersect = (p: Point, d: Point, q: Point, e: Point): Point | null => {
  const den = d[0] * e[1] - d[1] * e[0];
  if (Math.abs(den) < 1e-6) return null;
  const t = ((q[0] - p[0]) * e[1] - (q[1] - p[1]) * e[0]) / den;
  return [p[0] + d[0] * t, p[1] + d[1] * t];
};

/**
 * Lados rectos: cada lado pasa por su punto medio con la dirección corregida (0°, 45°, 90°...) y las
 * esquinas quedan donde se cruzan dos lados seguidos. Así un cuadrado a mano queda con ángulos rectos.
 */
const straighten = (vertices: Point[], closed: boolean): Point[] => {
  const segs = vertices.length - 1;
  const lines = Array.from({ length: segs }, (_, i) => {
    const [a, b] = [vertices[i], vertices[i + 1]];
    const { deg } = snapAngle(dirOf(a, b));
    const rad = (deg * Math.PI) / 180;
    return { p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as Point, d: [Math.cos(rad), Math.sin(rad)] as Point, a, b };
  });
  const corner = (i: number, j: number, fallback: Point) => intersect(lines[i].p, lines[i].d, lines[j].p, lines[j].d) ?? fallback;
  const project = (pt: Point, l: { p: Point; d: Point }): Point => {
    const t = (pt[0] - l.p[0]) * l.d[0] + (pt[1] - l.p[1]) * l.d[1];
    return [l.p[0] + l.d[0] * t, l.p[1] + l.d[1] * t];
  };
  const out: Point[] = [];
  if (closed) {
    for (let i = 0; i < segs; i++) out.push(corner((i - 1 + segs) % segs, i, vertices[i]));
    out.push([...out[0]] as Point);
  } else {
    out.push(project(vertices[0], lines[0]));
    for (let i = 1; i < segs; i++) out.push(corner(i - 1, i, vertices[i]));
    out.push(project(vertices[vertices.length - 1], lines[segs - 1]));
  }
  return out;
};

/** Giro (en grados, sin signo) en cada vértice interior. */
const turns = (v: Point[]) =>
  v.slice(1, -1).map((p, i) => {
    let d = Math.abs(dirOf(p, v[i + 2]) - dirOf(v[i], p));
    if (d > 180) d = 360 - d;
    return d;
  });

const shapeName = (sides: number, v: Point[]) => {
  if (sides === 3) return 'Triángulo';
  if (sides === 4) {
    const l = [dist(v[0], v[1]), dist(v[1], v[2])];
    return Math.abs(l[0] - l[1]) < Math.max(l[0], l[1]) * 0.12 ? 'Cuadrado' : 'Rectángulo';
  }
  return `Figura de ${sides} lados`;
};

const lineLabel = (deg: number, snapped: boolean) => {
  if (!snapped) return 'Recta';
  const a = ((deg % 180) + 180) % 180;
  return a === 0 ? 'Recta horizontal' : a === 90 ? 'Recta vertical (90°)' : 'Recta a 45°';
};

/** Reconoce lo que se quiso dibujar y lo devuelve corregido. null si el trazo es demasiado corto. */
export const recognize = (raw: Point[]): Recognized | null => {
  const pts = clean(raw);
  if (pts.length < 2) return null;
  const L = pathLen(pts);
  if (L < 0.8) return null;
  const start = pts[0];
  const end = pts[pts.length - 1];
  const chord = dist(start, end);
  const closed = L > 6 && chord < Math.max(1.2, L * 0.14);
  const tol = Math.max(0.5, L * 0.035);

  if (!closed) {
    // Recta: nada se aleja mucho de la línea entre los extremos.
    const dev = Math.max(...pts.map((p) => segDist(p, start, end)));
    if (pts.length === 2 || (dev < Math.max(0.35, L * 0.05) && chord > L * 0.85)) {
      const { deg, snapped } = snapAngle(dirOf(start, end));
      const rad = (deg * Math.PI) / 180;
      // Se mantiene el punto medio: la recta queda donde se dibujó.
      const mid: Point = [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2];
      const h = chord / 2;
      const v: Point[] = [
        [mid[0] - Math.cos(rad) * h, mid[1] - Math.sin(rad) * h],
        [mid[0] + Math.cos(rad) * h, mid[1] + Math.sin(rad) * h],
      ];
      return { kind: 'recta', points: v, vertices: v, closed: false, label: lineLabel(deg, snapped) };
    }
    // Arco de circunferencia.
    const fit = fitCircle(pts);
    if (fit && fit.err < 0.035 && fit.r < L * 2) {
      const from = (Math.atan2(start[1] - fit.c[1], start[0] - fit.c[0]) * 180) / Math.PI;
      const span = sweep(pts, fit.c);
      const arc = circlePoints(fit.c, fit.r, fit.r, from, span);
      return { kind: 'arco', points: arc, closed: false, label: 'Curva pareja (arco)' };
    }
    // Esquinas: pocos tramos rectos con giros marcados (una L, una Z, medio marco).
    const v = rdp(pts, tol);
    const t = turns(v);
    if (v.length >= 3 && v.length <= 7 && t.every((d) => d > 30)) {
      const s = straighten(v, false);
      return { kind: 'esquinas', points: roundCorners(s, polygonRadius(s)), vertices: s, closed: false, label: 'Tramos rectos con esquinas suaves' };
    }
    return { kind: 'curva', points: smoothPath(pts, 0.5), closed: false, label: 'Curva suavizada' };
  }

  // Cerrado: círculo, óvalo o figura con esquinas.
  const loop = [...pts.slice(0, -1), pts[0]] as Point[];
  const fit = fitCircle(loop);
  if (fit && fit.err < 0.065 && Math.abs(sweep(loop, fit.c)) > 300) {
    return { kind: 'circulo', points: circlePoints(fit.c, fit.r, fit.r), closed: true, label: 'Círculo perfecto' };
  }
  const xs = loop.map((p) => p[0]);
  const ys = loop.map((p) => p[1]);
  const c: Point = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  const rx = (Math.max(...xs) - Math.min(...xs)) / 2;
  const ry = (Math.max(...ys) - Math.min(...ys)) / 2;
  // Esquinas primero: un cuadrado también se parece un poco a un óvalo.
  const v = rdp(loop, tol);
  if (v.length >= 4 && v.length <= 9) {
    // El punto de inicio puede caer a mitad de un lado: si ahí no hay giro, se quita.
    let poly = v.slice(0, -1);
    const turnAt = (i: number) => {
      const a = poly[(i - 1 + poly.length) % poly.length];
      const b = poly[i];
      const d = poly[(i + 1) % poly.length];
      let x = Math.abs(dirOf(b, d) - dirOf(a, b));
      if (x > 180) x = 360 - x;
      return x;
    };
    poly = poly.filter((_, i) => turnAt(i) > 20);
    const sides = poly.length;
    const all = poly.map((_, i) => turnAt(i));
    if (sides >= 3 && sides <= 8 && all.every((d) => d > 25)) {
      const s = straighten([...poly, poly[0]], true);
      // Esquinas suaves en todo el lazo (roundCorners redondea también el punto de cierre).
      return { kind: 'esquinas', points: roundCorners(s, polygonRadius(s)), vertices: s, closed: true, label: `${shapeName(sides, s)} con esquinas suaves` };
    }
  }
  const ovalErr = Math.sqrt(loop.reduce((s2, p) => s2 + (Math.hypot((p[0] - c[0]) / rx, (p[1] - c[1]) / ry) - 1) ** 2, 0) / loop.length);
  if (rx > 0.5 && ry > 0.5 && ovalErr < 0.12) {
    return { kind: 'ovalo', points: circlePoints(c, rx, ry), closed: true, label: 'Óvalo perfecto' };
  }
  const smooth = smoothPath(loop, 0.5);
  if (smooth.length) smooth[smooth.length - 1] = [...smooth[0]] as Point;
  return { kind: 'curva', points: smooth, closed: true, label: 'Figura suavizada' };
};

/** Suaviza la esquina en el punto `at` de un camino: corta `r` cm a cada lado y une con una curva. */
export const filletAt = (path: Point[], at: number, r: number): Point[] => {
  if (at <= 0 || at >= path.length - 1) return path.slice();
  const walk = (dirStep: 1 | -1): { idx: number; pt: Point } => {
    let left = r;
    let i = at;
    while (i + dirStep >= 0 && i + dirStep < path.length) {
      const seg = dist(path[i], path[i + dirStep]);
      if (seg >= left) {
        const t = left / seg;
        return { idx: i + dirStep, pt: [path[i][0] + (path[i + dirStep][0] - path[i][0]) * t, path[i][1] + (path[i + dirStep][1] - path[i][1]) * t] };
      }
      left -= seg;
      i += dirStep;
    }
    return { idx: i, pt: [...path[i]] as Point };
  };
  const before = walk(-1);
  const after = walk(1);
  const corner = path[at];
  const curve: Point[] = [];
  const steps = 10;
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    const u = 1 - t;
    curve.push([u * u * before.pt[0] + 2 * u * t * corner[0] + t * t * after.pt[0], u * u * before.pt[1] + 2 * u * t * corner[1] + t * t * after.pt[1]]);
  }
  return [...path.slice(0, before.idx + 1), ...curve, ...path.slice(after.idx)];
};

export type AssistResult = { strokes: NeonStroke[]; label: string; id: string };

/**
 * Aplica el asistente a un trazo nuevo: lo reconoce y lo une con los extremos cercanos de los trazos que
 * ya hay. Devuelve la lista de trazos nueva, el id del trazo resultante y qué se hizo.
 */
export const assistStroke = (
  raw: Point[],
  strokes: readonly NeonStroke[],
  color: NeonColorId,
  newId: string,
  snapCm: number,
): AssistResult | null => {
  const shape = recognize(raw);
  if (!shape) return null;
  const labels = [shape.label];
  let points = shape.points;
  let list = strokes.slice();
  let id = newId;

  if (!shape.closed) {
    const ends = (p: Point[]) => [p[0], p[p.length - 1]] as const;
    const nearest = (pt: Point, skip?: string) => {
      let best: { s: NeonStroke; atEnd: boolean; d: number } | null = null;
      for (const s of list) {
        if (s.id === skip || s.points.length < 2) continue;
        const [a, b] = ends(s.points);
        // Un trazo cerrado (círculo) no tiene extremos libres.
        if (dist(a, b) < 0.05) continue;
        for (const [pt2, atEnd] of [[a, false], [b, true]] as const) {
          const d = dist(pt, pt2);
          if (d <= snapCm && (!best || d < best.d)) best = { s, atEnd, d };
        }
      }
      return best;
    };
    const base = shape.vertices ?? shape.points;
    const atStart = nearest(base[0]);
    const atEnd = nearest(base[base.length - 1], undefined);
    // Mueve un extremo hasta el otro trazo; en una recta el ángulo corregido se conserva.
    let v = base.map((p) => [...p] as Point);
    const moveEnd = (which: 'start' | 'end', target: Point) => {
      const i = which === 'start' ? 0 : v.length - 1;
      const delta: Point = [target[0] - v[i][0], target[1] - v[i][1]];
      if (shape.kind === 'recta' && !(atStart && atEnd)) v = v.map((p) => [p[0] + delta[0], p[1] + delta[1]] as Point);
      else if (shape.vertices) v[i] = target;
      else {
        // Curvas: se reparte el ajuste a lo largo del trazo para no deformar la punta.
        const n = v.length - 1;
        v = v.map((p, k) => {
          const w = which === 'start' ? 1 - k / n : k / n;
          return [p[0] + delta[0] * w, p[1] + delta[1] * w] as Point;
        });
      }
    };
    const targetOf = (hit: { s: NeonStroke; atEnd: boolean }) => (hit.atEnd ? hit.s.points[hit.s.points.length - 1] : hit.s.points[0]);
    if (atStart) moveEnd('start', targetOf(atStart));
    if (atEnd) moveEnd('end', targetOf(atEnd));
    // Guías: el extremo libre de una recta horizontal o vertical se alinea con las puntas de los otros trazos
    // (así el tercer lado de un cuadrado termina justo encima del primero y el cuarto cierra a 90°).
    if (shape.kind === 'recta' && v.length === 2) {
      const horizontal = Math.abs(v[0][1] - v[1][1]) < 1e-9;
      const vertical = Math.abs(v[0][0] - v[1][0]) < 1e-9;
      const axis: 0 | 1 | null = horizontal ? 0 : vertical ? 1 : null;
      if (axis !== null) {
        const others = list.flatMap((s) => (s.points.length >= 2 ? [s.points[0], s.points[s.points.length - 1]] : []));
        const free = [!atStart ? 0 : -1, !atEnd ? 1 : -1].filter((i) => i >= 0);
        for (const i of free) {
          let best: number | null = null;
          for (const o of others) {
            const d = Math.abs(o[axis] - v[i][axis]);
            if (d > 1e-9 && d <= snapCm && (best === null || d < Math.abs(best - v[i][axis]))) best = o[axis];
          }
          if (best !== null) v[i] = axis === 0 ? [best, v[i][1]] : [v[i][0], best];
        }
      }
    }
    const rounded = shape.vertices ? roundCorners(v, polygonRadius(v)) : v;
    points = rounded;
    if (atStart || atEnd) labels.push('unida al trazo de al lado');

    // Radio de las esquinas que forma este trazo: según su propio largo (en un cuadrado, todas iguales),
    // sin pasar del 45 % del tramo recto del otro lado.
    let myLen = 0;
    for (let i = 1; i < points.length; i++) myLen += dist(points[i - 1], points[i]);
    const myRadius = (otherStraight: number) => Math.min(cornerRadius(myLen, myLen), Math.max(CORNER_RADIUS_CM, otherStraight * 0.45));
    // Del mismo color se vuelve un solo tubo con la esquina suavizada.
    const join = (hit: { s: NeonStroke; atEnd: boolean } | null, mineAtStart: boolean) => {
      if (!hit || hit.s.color !== color) return;
      const other = hit.atEnd ? hit.s.points : hit.s.points.slice().reverse(); // termina en el punto de unión
      const mine = mineAtStart ? points : points.slice().reverse(); // empieza en el punto de unión
      const joined = [...other, ...mine.slice(1)];
      // Esquina proporcional a los dos tramos rectos que se juntan (el último del otro tubo y el primero del nuevo).
      const r = myRadius(dist(other[other.length - 1], other[other.length - 2]));
      points = filletAt(joined, other.length - 1, r);
      if (!mineAtStart) points = points.reverse();
      list = list.filter((s) => s.id !== hit.s.id);
      id = hit.s.id;
    };
    const startHit = atStart;
    const endHit = atEnd && (!atStart || atEnd.s.id !== atStart.s.id || atEnd.atEnd !== atStart.atEnd) ? atEnd : null;
    join(startHit, true);
    if (endHit && list.some((s) => s.id === endHit.s.id)) join(endHit, false);
    // Si los dos extremos del tubo quedaron en el mismo punto, se cierra la figura y esa esquina también se suaviza.
    else if (endHit && startHit && endHit.s.id === startHit.s.id && startHit.s.color === color && points.length > 3) {
      const loop = [...points.slice(0, -1), points[0]];
      const half = Math.floor(loop.length / 2);
      const rotated = [...loop.slice(half, -1), ...loop.slice(0, half + 1)];
      const r = myRadius(Math.min(dist(points[0], points[1]), dist(points[points.length - 1], points[points.length - 2])));
      points = filletAt(rotated, loop.length - 1 - half, r);
      labels.push('figura cerrada');
    }
  }
  list.push({ id, color, points });
  return { strokes: list, label: labels.join(', '), id };
};

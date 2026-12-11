/** Utilidades de trazado que imitan cómo se dobla el neón flex. */
import type { Point } from './types';

const samePoint = (a: Point, b: Point) => Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6;

/**
 * Une en un solo camino los que se tocan por un extremo donde solo llegan dos (como se dobla un tubo de neón:
 * las dos piernas de la A son un tubo). Donde se cruzan tres o más, quedan separados.
 */
export const joinPaths = (paths: Point[][]): Point[][] => {
  const list = paths.filter((p) => p.length >= 2).map((p) => p.slice());
  const ends = (p: Point) => list.reduce((n, q) => n + (samePoint(q[0], p) ? 1 : 0) + (samePoint(q[q.length - 1], p) ? 1 : 0), 0);
  let merged = true;
  while (merged) {
    merged = false;
    outer: for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i];
        const b = list[j];
        const a0 = a[0], a1 = a[a.length - 1], b0 = b[0], b1 = b[b.length - 1];
        let joined: Point[] | null = null;
        if (samePoint(a1, b0) && ends(a1) === 2) joined = [...a, ...b.slice(1)];
        else if (samePoint(a1, b1) && ends(a1) === 2) joined = [...a, ...b.slice(0, -1).reverse()];
        else if (samePoint(a0, b1) && ends(a0) === 2) joined = [...b, ...a.slice(1)];
        else if (samePoint(a0, b0) && ends(a0) === 2) joined = [...b.slice().reverse(), ...a.slice(1)];
        if (joined) {
          list.splice(j, 1);
          list[i] = joined;
          merged = true;
          break outer;
        }
      }
    }
  }
  return list;
};

/**
 * Redondea cada esquina de un camino con un doblez de radio `radius` (cm), como se dobla el neón flex: corta
 * cada esquina hasta un 45 % de sus tramos y la reemplaza por una curva. Los extremos no cambian.
 */
export const roundCorners = (input: Point[], radius: number): Point[] => {
  if (input.length < 3 || radius <= 0) return input.slice();
  let points = input;
  // Camino cerrado (como la O): empieza a mitad de su primer tramo para redondear también el punto de cierre.
  if (input.length > 3 && samePoint(input[0], input[input.length - 1])) {
    const m: Point = [(input[0][0] + input[1][0]) / 2, (input[0][1] + input[1][1]) / 2];
    points = [m, ...input.slice(1, -1), input[0], m];
  }
  const out: Point[] = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const [p0, p1, p2] = [points[i - 1], points[i], points[i + 1]];
    const l1 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    const l2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    if (l1 < 1e-9 || l2 < 1e-9) continue;
    const d1 = Math.min(radius, l1 * 0.45);
    const d2 = Math.min(radius, l2 * 0.45);
    const a: Point = [p1[0] + ((p0[0] - p1[0]) / l1) * d1, p1[1] + ((p0[1] - p1[1]) / l1) * d1];
    const b: Point = [p1[0] + ((p2[0] - p1[0]) / l2) * d2, p1[1] + ((p2[1] - p1[1]) / l2) * d2];
    // Más puntos cuanto más cerrada la esquina (unos 6° de giro entre puntos).
    const cos = ((p0[0] - p1[0]) * (p2[0] - p1[0]) + (p0[1] - p1[1]) * (p2[1] - p1[1])) / (l1 * l2);
    const turn = 180 - (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
    const steps = Math.max(2, Math.ceil(turn / 6));
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const u = 1 - t;
      out.push([u * u * a[0] + 2 * u * t * p1[0] + t * t * b[0], u * u * a[1] + 2 * u * t * p1[1] + t * t * b[1]]);
    }
  }
  out.push(points[points.length - 1]);
  return out;
};

/**
 * Suaviza un contorno cerrado (como el neón que rodea un logo) para que el tubo no haga puntas: lo
 * reparte en puntos parejos y promedia cada punto con sus vecinos a lo largo de unos `radius` cm.
 * Devuelve el lazo cerrado (el último punto repite el primero).
 */
export const smoothLoop = (input: Point[], radius: number): Point[] => {
  const pts = input.length > 1 && samePoint(input[0], input[input.length - 1]) ? input.slice(0, -1) : input.slice();
  if (pts.length < 3 || radius <= 0) return input.slice();
  let total = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    total += Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  const step = radius / 3;
  const n = Math.max(12, Math.round(total / step));
  // Puntos repartidos a la misma distancia a lo largo del lazo.
  const even: Point[] = [];
  let seg = 0;
  let segStart = 0;
  for (let k = 0; k < n; k++) {
    const at = (k * total) / n;
    for (;;) {
      const a = pts[seg % pts.length];
      const b = pts[(seg + 1) % pts.length];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (at <= segStart + len || seg >= pts.length - 1) {
        const t = len > 1e-9 ? Math.min(1, Math.max(0, (at - segStart) / len)) : 0;
        even.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
        break;
      }
      segStart += len;
      seg++;
    }
  }
  // Promedio móvil circular, dos pasadas (casi una campana de Gauss del ancho del radio).
  let cur = even;
  const half = 3;
  for (let pass = 0; pass < 2; pass++) {
    cur = cur.map((_, i) => {
      let sx = 0;
      let sy = 0;
      for (let j = -half; j <= half; j++) {
        const p = cur[(i + j + n) % n];
        sx += p[0];
        sy += p[1];
      }
      return [sx / (half * 2 + 1), sy / (half * 2 + 1)] as Point;
    });
  }
  return [...cur, [cur[0][0], cur[0][1]]];
};

/**
 * Convierte el atributo "d" de un trazo SVG en polilíneas (una por subcamino), para pasar íconos de
 * línea a tubos de neón. Soporta M L H V C S Q T A Z, absolutos y relativos.
 */
import type { Point } from './types';

/** Distancia aproximada entre puntos de las curvas, en unidades del SVG (los íconos miden 24). */
const STEP = 0.4;

const dist = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const stepsFor = (length: number) => Math.max(2, Math.min(200, Math.ceil(length / STEP)));

const cubic = (p0: Point, p1: Point, p2: Point, p3: Point): Point[] => {
  const n = stepsFor(dist(p0, p1) + dist(p1, p2) + dist(p2, p3));
  const out: Point[] = [];
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    out.push([
      u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
      u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
    ]);
  }
  return out;
};

const quadratic = (p0: Point, p1: Point, p2: Point): Point[] => {
  const n = stepsFor(dist(p0, p1) + dist(p1, p2));
  const out: Point[] = [];
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    out.push([u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]]);
  }
  return out;
};

/** Arco elíptico (conversión de extremos a centro de la especificación SVG, apéndice F.6.5). */
const arc = (p0: Point, rxIn: number, ryIn: number, angleDeg: number, largeArc: boolean, sweep: boolean, p: Point): Point[] => {
  let rx = Math.abs(rxIn);
  let ry = Math.abs(ryIn);
  if (rx === 0 || ry === 0 || (p0[0] === p[0] && p0[1] === p[1])) return [p];
  const phi = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(phi);
  const sin = Math.sin(phi);
  const dx = (p0[0] - p[0]) / 2;
  const dy = (p0[1] - p[1]) / 2;
  const x1 = cos * dx + sin * dy;
  const y1 = -sin * dx + cos * dy;
  const lambda = (x1 * x1) / (rx * rx) + (y1 * y1) / (ry * ry);
  if (lambda > 1) {
    rx *= Math.sqrt(lambda);
    ry *= Math.sqrt(lambda);
  }
  const num = rx * rx * ry * ry - rx * rx * y1 * y1 - ry * ry * x1 * x1;
  const den = rx * rx * y1 * y1 + ry * ry * x1 * x1;
  const coef = (largeArc !== sweep ? 1 : -1) * Math.sqrt(Math.max(0, num / den));
  const cxp = (coef * rx * y1) / ry;
  const cyp = (-coef * ry * x1) / rx;
  const cx = cos * cxp - sin * cyp + (p0[0] + p[0]) / 2;
  const cy = sin * cxp + cos * cyp + (p0[1] + p[1]) / 2;
  const angle = (ux: number, uy: number, vx: number, vy: number) => Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
  const t1 = angle(1, 0, (x1 - cxp) / rx, (y1 - cyp) / ry);
  let dt = angle((x1 - cxp) / rx, (y1 - cyp) / ry, (-x1 - cxp) / rx, (-y1 - cyp) / ry);
  if (!sweep && dt > 0) dt -= 2 * Math.PI;
  if (sweep && dt < 0) dt += 2 * Math.PI;
  const n = stepsFor(Math.abs(dt) * Math.max(rx, ry));
  const out: Point[] = [];
  for (let i = 1; i < n; i++) {
    const t = t1 + (dt * i) / n;
    const ex = rx * Math.cos(t);
    const ey = ry * Math.sin(t);
    out.push([cos * ex - sin * ey + cx, sin * ex + cos * ey + cy]);
  }
  out.push(p);
  return out;
};

const isCommand = (c: string) => /[MmLlHhVvCcSsQqTtAaZz]/.test(c);

export const svgPathToPolylines = (d: string): Point[][] => {
  let i = 0;
  const skip = () => {
    while (i < d.length && /[\s,]/.test(d[i])) i++;
  };
  const number = (): number | null => {
    skip();
    const m = /^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/.exec(d.slice(i));
    if (!m) return null;
    i += m[0].length;
    return Number(m[0]);
  };
  const flag = (): boolean | null => {
    skip();
    if (d[i] === '0' || d[i] === '1') return d[i++] === '1';
    return null;
  };

  const paths: Point[][] = [];
  let current: Point[] = [];
  let pos: Point = [0, 0];
  let start: Point = [0, 0];
  let lastCtrl: Point | null = null;
  let lastCmd = '';
  const finish = () => {
    if (current.length >= 2) paths.push(current);
    current = [];
  };
  const lineTo = (p: Point) => {
    if (!current.length) current.push(pos);
    current.push(p);
    pos = p;
  };

  let cmd = '';
  while (i < d.length) {
    skip();
    if (i >= d.length) break;
    if (isCommand(d[i])) cmd = d[i++];
    else if (!cmd || /[Zz]/.test(cmd)) break;
    const rel = cmd === cmd.toLowerCase();
    const base: Point = rel ? pos : [0, 0];
    const C = cmd.toUpperCase();
    const pt = (): Point | null => {
      const x = number();
      const y = number();
      return x === null || y === null ? null : [base[0] + x, base[1] + y];
    };
    let ok = true;
    if (C === 'Z') {
      if (current.length) lineTo(start);
      finish();
      pos = start;
      lastCtrl = null;
    } else if (C === 'M') {
      const p = pt();
      if (!p) break;
      finish();
      pos = p;
      start = p;
      current = [p];
      // Los pares que siguen a un M son líneas.
      cmd = rel ? 'l' : 'L';
      lastCtrl = null;
    } else if (C === 'L') {
      const p = pt();
      if ((ok = !!p)) lineTo(p!);
      lastCtrl = null;
    } else if (C === 'H') {
      const x = number();
      if ((ok = x !== null)) lineTo([(rel ? pos[0] : 0) + x!, pos[1]]);
      lastCtrl = null;
    } else if (C === 'V') {
      const y = number();
      if ((ok = y !== null)) lineTo([pos[0], (rel ? pos[1] : 0) + y!]);
      lastCtrl = null;
    } else if (C === 'C' || C === 'S') {
      const c1: Point | null =
        C === 'C' ? pt() : lastCtrl && /[CcSs]/.test(lastCmd) ? [2 * pos[0] - lastCtrl[0], 2 * pos[1] - lastCtrl[1]] : pos;
      const c2 = pt();
      const p = pt();
      if ((ok = !!(c1 && c2 && p))) {
        if (!current.length) current.push(pos);
        current.push(...cubic(pos, c1!, c2!, p!));
        pos = p!;
        lastCtrl = c2;
      }
    } else if (C === 'Q' || C === 'T') {
      const c1: Point | null =
        C === 'Q' ? pt() : lastCtrl && /[QqTt]/.test(lastCmd) ? [2 * pos[0] - lastCtrl[0], 2 * pos[1] - lastCtrl[1]] : pos;
      const p = pt();
      if ((ok = !!(c1 && p))) {
        if (!current.length) current.push(pos);
        current.push(...quadratic(pos, c1!, p!));
        pos = p!;
        lastCtrl = c1;
      }
    } else if (C === 'A') {
      const rx = number();
      const ry = number();
      const rot = number();
      const large = flag();
      const sweep = flag();
      const p = pt();
      if ((ok = rx !== null && ry !== null && rot !== null && large !== null && sweep !== null && !!p)) {
        if (!current.length) current.push(pos);
        current.push(...arc(pos, rx!, ry!, rot!, large!, sweep!, p!));
        pos = p!;
      }
      lastCtrl = null;
    } else {
      break;
    }
    if (!ok) break;
    lastCmd = cmd;
  }
  finish();
  return paths;
};

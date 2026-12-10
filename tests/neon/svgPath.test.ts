import { describe, expect, test } from 'vitest';
import { svgPathToPolylines } from '../../utils/neon/svgPath';
import type { Point } from '../../utils/neon/types';

const close = (a: Point, b: Point, eps = 0.05) => Math.hypot(a[0] - b[0], a[1] - b[1]) < eps;

describe('svgPathToPolylines', () => {
  test('líneas absolutas y relativas, H y V', () => {
    expect(svgPathToPolylines('M3 10h14v5l-2 2L1 1')).toEqual([[[3, 10], [17, 10], [17, 15], [15, 17], [1, 1]]]);
  });
  test('varios subcaminos y Z cierra volviendo al inicio', () => {
    const r = svgPathToPolylines('M0 0h4v4z m10 0 l1 1');
    expect(r).toHaveLength(2);
    expect(r[0][r[0].length - 1]).toEqual([0, 0]);
    expect(r[1]).toEqual([[10, 0], [11, 1]]);
  });
  test('M seguido de pares extra son líneas', () => {
    expect(svgPathToPolylines('M0 0 5 0 5 5')).toEqual([[[0, 0], [5, 0], [5, 5]]]);
  });
  test('números pegados como .5.5 y -1-2', () => {
    expect(svgPathToPolylines('M.5.5l-1-2')).toEqual([[[0.5, 0.5], [-0.5, -1.5]]]);
  });
  test('curva cúbica pasa por sus extremos y se aproxima a la curva', () => {
    const [p] = svgPathToPolylines('M0 0C0 10 10 10 10 0');
    expect(p[0]).toEqual([0, 0]);
    expect(close(p[p.length - 1], [10, 0])).toBe(true);
    const mid = p.reduce((best, q) => (q[1] > best[1] ? q : best));
    expect(mid[1]).toBeCloseTo(7.5, 0);
  });
  test('cuadrática y S/T reflejan el control anterior', () => {
    const [q] = svgPathToPolylines('M0 0Q5 10 10 0T20 0');
    expect(close(q[q.length - 1], [20, 0])).toBe(true);
    expect(Math.min(...q.map((p) => p[1]))).toBeLessThan(-4);
    const [s] = svgPathToPolylines('M0 0c0 4 4 4 4 0s4 -4 4 0');
    expect(close(s[s.length - 1], [8, 0])).toBe(true);
  });
  test('arco: medio círculo de radio 2 pasa por el punto más alejado', () => {
    const [p] = svgPathToPolylines('M0 0a2 2 0 0 1 4 0');
    expect(close(p[p.length - 1], [4, 0])).toBe(true);
    // barrido horario (sweep 1) con y hacia abajo: pasa por (2, -2).
    expect(p.some((q) => close(q, [2, -2], 0.1))).toBe(true);
    for (const q of p) expect(Math.hypot(q[0] - 2, q[1])).toBeCloseTo(2, 1);
  });
  test('círculo completo con dos arcos', () => {
    const [p] = svgPathToPolylines('M7 12a5 5 0 1 0 10 0a5 5 0 1 0 -10 0');
    for (const q of p) expect(Math.hypot(q[0] - 12, q[1] - 12)).toBeCloseTo(5, 1);
    expect(p.length).toBeGreaterThan(16);
  });
  test('arco con radio demasiado chico se agranda', () => {
    const [p] = svgPathToPolylines('M0 0A1 1 0 0 1 10 0');
    expect(close(p[p.length - 1], [10, 0])).toBe(true);
  });
  test('texto inválido no rompe', () => {
    expect(svgPathToPolylines('')).toEqual([]);
    expect(svgPathToPolylines('hola')).toEqual([]);
  });
});

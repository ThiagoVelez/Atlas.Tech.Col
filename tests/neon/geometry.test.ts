import { describe, expect, test } from 'vitest';
import { designBounds, designPaths, metersByColor, pathLength, simplify, smoothPath } from '../../utils/neon/geometry';
import { emptyDesign } from '../../utils/neon/colors';
import type { NeonDesign, Point } from '../../utils/neon/types';

const withStrokes = (strokes: NeonDesign['strokes']): NeonDesign => ({ ...emptyDesign(), strokes });
const hasNaN = (pts: Point[]) => pts.some(([x, y]) => Number.isNaN(x) || Number.isNaN(y));

describe('pathLength', () => {
  test('3-4-5', () => expect(pathLength([[0, 0], [3, 4]])).toBe(5));
  test('menos de dos puntos mide 0', () => expect(pathLength([[2, 2]])).toBe(0));
});

describe('simplify', () => {
  test('100 puntos colineales quedan en 2', () => {
    const pts: Point[] = Array.from({ length: 100 }, (_, i) => [i, 0]);
    expect(simplify(pts, 0.3)).toEqual([[0, 0], [99, 0]]);
  });
  test('quita puntos repetidos consecutivos', () => {
    expect(simplify([[0, 0], [0, 0], [5, 5], [5, 5]], 0.3)).toEqual([[0, 0], [5, 5]]);
  });
});

describe('smoothPath', () => {
  test('un clic sin arrastrar no produce camino', () => {
    expect(smoothPath([[1, 1]])).toEqual([]);
    expect(smoothPath([[1, 1], [1, 1], [1, 1]])).toEqual([]);
  });
  test('una línea conserva sus extremos y no tiene NaN', () => {
    const out = smoothPath([[0, 0], [4, 0], [10, 0]]);
    expect(out[0]).toEqual([0, 0]);
    expect(out[out.length - 1]).toEqual([10, 0]);
    expect(hasNaN(out)).toBe(false);
    expect(out.length).toBeGreaterThan(10);
  });
  test('una curva de mano alzada queda continua y sin NaN', () => {
    const raw: Point[] = Array.from({ length: 40 }, (_, i) => [i, Math.sin(i / 5) * 5 + (i % 2 ? 0.1 : -0.1)]);
    const out = smoothPath(raw);
    expect(hasNaN(out)).toBe(false);
    for (let i = 1; i < out.length; i++) {
      expect(Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1])).toBeLessThan(1.5);
    }
  });
});

describe('metros de neón', () => {
  test('por color, en el orden de la paleta', () => {
    const d = withStrokes([
      { id: 'a', color: 'azul', points: [[0, 0], [50, 0]] },
      { id: 'b', color: 'rojo', points: [[0, 0], [100, 0]] },
    ]);
    expect(metersByColor(d)).toEqual([
      { color: 'rojo', meters: 1 },
      { color: 'azul', meters: 0.5 },
    ]);
  });
  test('diseño vacío: sin metros ni límites', () => {
    expect(metersByColor(emptyDesign())).toEqual([]);
    expect(designBounds(emptyDesign())).toBeNull();
  });
  test('designPaths omite trazos de un solo punto', () => {
    expect(designPaths(withStrokes([{ id: 'a', color: 'rojo', points: [[3, 3]] }]))).toEqual([]);
  });
  test('designBounds abarca todos los trazos', () => {
    const d = withStrokes([{ id: 'a', color: 'rojo', points: [[5, 10], [20, 4]] }]);
    expect(designBounds(d)).toEqual({ minX: 5, minY: 4, maxX: 20, maxY: 10 });
  });
});

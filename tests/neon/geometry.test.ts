import { describe, expect, test } from 'vitest';
import { designBounds, designPaths, joinPaths, metersByColor, pathLength, roundCorners, simplify, smoothPath } from '../../utils/neon/geometry';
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

/** Mayor giro (en grados) entre tramos seguidos de un camino. */
const maxTurn = (pts: Point[]) => {
  let max = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const a = Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]);
    const b = Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]);
    let d = Math.abs(b - a) * (180 / Math.PI);
    if (d > 180) d = 360 - d;
    max = Math.max(max, d);
  }
  return max;
};

describe('roundCorners (dobleces como el neón real)', () => {
  test('una esquina en L queda redondeada, sin quiebres fuertes', () => {
    const out = roundCorners([[0, 0], [10, 0], [10, 10]], 2);
    expect(maxTurn([[0, 0], [10, 0], [10, 10]])).toBeCloseTo(90);
    expect(maxTurn(out)).toBeLessThan(20);
    expect(out.some(([x, y]) => x === 10 && y === 0)).toBe(false);
  });
  test('conserva los extremos', () => {
    const out = roundCorners([[0, 0], [10, 0], [10, 10]], 2);
    expect(out[0]).toEqual([0, 0]);
    expect(out[out.length - 1]).toEqual([10, 10]);
  });
  test('un tramo recto o de un punto no cambia', () => {
    expect(roundCorners([[0, 0], [5, 0]], 2)).toEqual([[0, 0], [5, 0]]);
    expect(roundCorners([[1, 1]], 2)).toEqual([[1, 1]]);
  });
  test('el redondeo no se come tramos cortos', () => {
    const out = roundCorners([[0, 0], [1, 0], [1, 1]], 5);
    for (const [x, y] of out) {
      expect(x).toBeGreaterThanOrEqual(-1e-9);
      expect(x).toBeLessThanOrEqual(1 + 1e-9);
      expect(y).toBeGreaterThanOrEqual(-1e-9);
      expect(y).toBeLessThanOrEqual(1 + 1e-9);
    }
  });
});

describe('joinPaths', () => {
  test('une dos caminos que comparten un extremo', () => {
    const out = joinPaths([[[0, 0], [5, 5]], [[5, 5], [10, 0]]]);
    expect(out).toEqual([[[0, 0], [5, 5], [10, 0]]]);
  });
  test('también si hay que darle la vuelta a uno', () => {
    const out = joinPaths([[[5, 5], [0, 0]], [[5, 5], [10, 0]]]);
    expect(out).toHaveLength(1);
    expect(out[0]).toHaveLength(3);
  });
  test('no une donde se encuentran tres caminos', () => {
    expect(joinPaths([[[0, 0], [5, 5]], [[5, 5], [10, 0]], [[5, 5], [5, 10]]])).toHaveLength(3);
  });
  test('encadena varios', () => {
    expect(joinPaths([[[0, 0], [1, 0]], [[1, 0], [2, 0]], [[2, 0], [3, 1]]])).toHaveLength(1);
  });
});

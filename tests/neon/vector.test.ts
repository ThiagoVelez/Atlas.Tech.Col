import { describe, expect, test } from 'vitest';
import {
  bendSegment,
  bezierPoint,
  deleteNode,
  fitVPath,
  moveHandle,
  moveNode,
  nearestOnPath,
  sampleVPath,
  segmentControls,
  setNodeCorner,
  simplifyVPath,
  splitSegment,
  strokeFromVPath,
  strokeVPath,
  type VPath,
} from '../../utils/neon/vector';
import { scaleElement, translateElement } from '../../utils/neon/edit';
import { emptyDesign } from '../../utils/neon/colors';
import { parseDesign } from '../../utils/neon/storage';
import type { NeonDesign, NeonStroke, Point } from '../../utils/neon/types';

const line = (): VPath => fitVPath([[0, 0], [30, 0]]);
const close = (a: Point, b: Point, eps = 1e-6) => Math.hypot(a[0] - b[0], a[1] - b[1]) < eps;
const maxY = (pts: Point[]) => Math.max(...pts.map((p) => p[1]));
const minY = (pts: Point[]) => Math.min(...pts.map((p) => p[1]));

describe('curvar una línea como vector', () => {
  test('una recta queda con dos nodos y su curva es recta', () => {
    const path = line();
    expect(path.nodes).toHaveLength(2);
    const pts = sampleVPath(path);
    expect(maxY(pts)).toBeCloseTo(0, 6);
    expect(minY(pts)).toBeCloseTo(0, 6);
  });

  test('arrastrar la línea desde un punto: ese punto de la curva sigue al dedo', () => {
    const bent = bendSegment(line(), 0, 0.5, [0, 6]);
    const mid = bezierPoint(segmentControls(bent, 0), 0.5);
    expect(mid[0]).toBeCloseTo(15, 6);
    expect(mid[1]).toBeCloseTo(6, 6);
    // Los extremos no se mueven.
    expect(bent.nodes[0].p).toEqual([0, 0]);
    expect(bent.nodes[1].p).toEqual([30, 0]);
  });

  test('arrastres hacia lados opuestos forman una S (la cola del zorro)', () => {
    // Como con el dedo: la línea se agarra a un tercio y se lleva arriba, a dos tercios y se lleva abajo,
    // y se retoca el primer lado (cada arrastre lleva ese punto de la curva a donde se suelta).
    const pull = (path: VPath, t: number, y: number) => {
      const at = bezierPoint(segmentControls(path, 0), t);
      return bendSegment(path, 0, t, [0, y - at[1]]);
    };
    const path = pull(pull(pull(line(), 1 / 3, -5), 2 / 3, 5), 1 / 3, -5);
    expect(path.nodes).toHaveLength(2);
    const pts = sampleVPath(path);
    expect(bezierPoint(segmentControls(path, 0), 1 / 3)[1]).toBeCloseTo(-5, 6);
    expect(minY(pts)).toBeLessThan(-4);
    expect(maxY(pts)).toBeGreaterThan(3);
    // Primera mitad hacia arriba (y negativa), segunda hacia abajo: una sola vuelta de cada lado.
    expect(Math.max(...pts.filter((p) => p[0] > 2 && p[0] < 12).map((p) => p[1]))).toBeLessThan(0);
    expect(Math.min(...pts.filter((p) => p[0] > 18 && p[0] < 28).map((p) => p[1]))).toBeGreaterThan(0);
  });

  test('agregar un nodo no cambia la forma', () => {
    const bent = bendSegment(line(), 0, 0.4, [0, 8]);
    const { path, index } = splitSegment(bent, 0, 0.3);
    expect(path.nodes).toHaveLength(3);
    expect(index).toBe(1);
    // El primer tramo nuevo es la curva de 0 a 0,3 y el segundo, de 0,3 a 1.
    for (const t of [0.1, 0.2]) expect(close(bezierPoint(segmentControls(path, 0), t / 0.3), bezierPoint(segmentControls(bent, 0), t), 1e-9)).toBe(true);
    for (const t of [0.5, 0.9]) expect(close(bezierPoint(segmentControls(path, 1), (t - 0.3) / 0.7), bezierPoint(segmentControls(bent, 0), t), 1e-9)).toBe(true);
    expect(nearestOnPath(path, bezierPoint(segmentControls(bent, 0), 0.6))!.dist).toBeLessThan(0.05);
  });

  test('mover un nodo arrastra sus manijas; mover una manija de un nodo suave gira la otra', () => {
    const { path } = splitSegment(bendSegment(line(), 0, 0.5, [0, 8]), 0, 0.5);
    const moved = moveNode(path, 1, [15, 20]);
    expect(moved.nodes[1].p).toEqual([15, 20]);
    const d = [moved.nodes[1].o[0] - path.nodes[1].o[0], moved.nodes[1].o[1] - path.nodes[1].o[1]];
    expect(d[0]).toBeCloseTo(15 - path.nodes[1].p[0], 6);
    expect(d[1]).toBeCloseTo(20 - path.nodes[1].p[1], 6);

    const n = path.nodes[1];
    const turned = moveHandle(path, 1, 'o', [n.p[0], n.p[1] - 5]);
    const t = turned.nodes[1];
    // La manija de entrada queda del otro lado, en línea.
    const cross = (t.o[0] - t.p[0]) * (t.i[1] - t.p[1]) - (t.o[1] - t.p[1]) * (t.i[0] - t.p[0]);
    expect(Math.abs(cross)).toBeLessThan(1e-6);
    expect(t.i[1]).toBeGreaterThan(t.p[1]);
  });

  test('esquina: las manijas se mueven por separado; volver a suave las pone en línea', () => {
    const { path } = splitSegment(line(), 0, 0.5);
    const corner = setNodeCorner(path, 1, true);
    expect(corner.nodes[1].corner).toBe(true);
    expect(corner.nodes[1].i).toEqual(corner.nodes[1].p);
    const moved = moveHandle(corner, 1, 'o', [20, -5]);
    expect(moved.nodes[1].i).toEqual(corner.nodes[1].i);
    const smooth = setNodeCorner(moved, 1, false);
    expect(smooth.nodes[1].corner).toBeUndefined();
  });

  test('borrar nodo deja al menos dos', () => {
    const { path } = splitSegment(line(), 0, 0.5);
    expect(deleteNode(path, 1).nodes).toHaveLength(2);
    expect(deleteNode(line(), 0).nodes).toHaveLength(2);
  });
});

describe('convertir un trazo en curvas', () => {
  test('una curva temblorosa queda con pocos nodos y sin perder la forma', () => {
    const pts: Point[] = [];
    for (let k = 0; k <= 200; k++) {
      const x = k * 0.2;
      pts.push([x, 5 * Math.sin(x / 6) + (k % 2 ? 0.05 : -0.05)]);
    }
    const path = fitVPath(pts);
    expect(path.nodes.length).toBeLessThan(25);
    for (const p of pts.filter((_, i) => i % 10 === 0)) expect(nearestOnPath(path, p)!.dist).toBeLessThan(0.6);
  });

  test('las esquinas de un cuadrado quedan como esquinas y el camino cerrado', () => {
    const sq: Point[] = [[0, 0], [20, 0], [20, 20], [0, 20], [0, 0]];
    const path = fitVPath(sq);
    expect(path.closed).toBe(true);
    expect(path.nodes).toHaveLength(4);
    expect(path.nodes.every((n) => n.corner)).toBe(true);
    const pts = sampleVPath(path);
    expect(close(pts[0], pts[pts.length - 1])).toBe(true);
  });

  test('simplificar deja menos nodos', () => {
    const pts: Point[] = [];
    for (let k = 0; k <= 100; k++) pts.push([k * 0.4, 6 * Math.sin(k / 8)]);
    const path = fitVPath(pts, 0.05);
    expect(simplifyVPath(path).nodes.length).toBeLessThan(path.nodes.length);
  });
});

describe('trazos vectoriales en el diseño', () => {
  const base: NeonStroke = { id: 'cola', color: 'naranja', points: [[0, 0], [30, 0]] };
  const vec = strokeFromVPath(base, bendSegment(line(), 0, 0.5, [0, 6]));
  const design: NeonDesign = { ...emptyDesign('negra'), strokes: [vec] };

  test('el trazo guarda sus nodos y su curva muestreada', () => {
    expect(vec.nodes).toHaveLength(2);
    expect(maxY(vec.points)).toBeCloseTo(6, 0);
    expect(strokeVPath(vec).nodes[0].o).toEqual(vec.nodes![0].o);
  });

  test('se guarda y se lee con sus nodos', () => {
    const back = parseDesign(JSON.parse(JSON.stringify(design)))!;
    expect(back.strokes[0].nodes).toEqual(vec.nodes);
  });

  test('nodos inválidos se descartan y el trazo queda con sus puntos', () => {
    const bad = { ...design, strokes: [{ ...vec, nodes: [{ p: [0, 0] }, { p: 'x' }] }] };
    const back = parseDesign(JSON.parse(JSON.stringify(bad)))!;
    expect(back.strokes[0].nodes).toBeUndefined();
    expect(back.strokes[0].points.length).toBe(vec.points.length);
  });

  test('mover y escalar llevan los nodos con el trazo', () => {
    const moved = translateElement(design, 'cola', 10, 5).strokes[0];
    expect(moved.nodes![0].p).toEqual([10, 5]);
    expect(strokeVPath(moved).nodes[0].p).toEqual([10, 5]);
    const scaled = scaleElement(design, 'cola', 2, [0, 0]).strokes[0];
    expect(scaled.nodes![1].p).toEqual([60, 0]);
    expect(maxY(scaled.points)).toBeCloseTo(12, 0);
  });

  test('si otra herramienta cambió los puntos, los nodos viejos no se usan', () => {
    const changed: NeonStroke = { ...vec, points: [[0, 0], [10, 10]] };
    const path = strokeVPath(changed);
    expect(path.nodes[1].p).toEqual([10, 10]);
  });
});

describe('las curvas no se pasan del dibujo', () => {
  test('un rectángulo de esquinas redondeadas no hace colitas hacia afuera', () => {
    // Contorno como el de Calcar: tramos rectos largos y esquinas redondeadas con muchos puntos.
    const pts: Point[] = [];
    const r = 2;
    const corner = (cx: number, cy: number, a0: number) => {
      for (let k = 0; k <= 8; k++) {
        const a = a0 + (k / 8) * (Math.PI / 2);
        pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
      }
    };
    corner(38, 2, -Math.PI / 2);
    corner(38, 10, 0);
    corner(2, 10, Math.PI / 2);
    corner(2, 2, Math.PI);
    pts.push(pts[0]);
    const path = fitVPath(pts, 0.3);
    expect(path.closed).toBe(true);
    const out = sampleVPath(path);
    const xs = out.map((p) => p[0]);
    const ys = out.map((p) => p[1]);
    expect(Math.min(...xs)).toBeGreaterThan(-0.15);
    expect(Math.max(...xs)).toBeLessThan(40.15);
    expect(Math.min(...ys)).toBeGreaterThan(-0.15);
    expect(Math.max(...ys)).toBeLessThan(12.15);
  });
});

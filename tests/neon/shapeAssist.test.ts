import { describe, expect, test } from 'vitest';
import { assistStroke, fitCircle, recognize } from '../../utils/neon/shapeAssist';
import type { NeonStroke, Point } from '../../utils/neon/types';

// Pulso imperfecto: un temblor pequeño y repetible (sin azar, para que la prueba sea estable).
const shake = (pts: Point[], amp = 0.25): Point[] => pts.map(([x, y], i) => [x + Math.sin(i * 1.7) * amp, y + Math.cos(i * 2.3) * amp]);
const lineFrom = (a: Point, b: Point, n = 30): Point[] => Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
const angleOf = (a: Point, b: Point) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
const near = (a: Point, b: Point, tol = 1e-6) => Math.hypot(a[0] - b[0], a[1] - b[1]) < tol;

describe('reconocer lo que se quiso dibujar', () => {
  test('una línea un poco torcida queda vertical exacta (90°)', () => {
    const r = recognize(shake(lineFrom([20, 10], [21.5, 40])))!;
    expect(r.kind).toBe('recta');
    expect(r.points).toHaveLength(2);
    expect(Math.abs(Math.abs(angleOf(r.points[0], r.points[1])) - 90)).toBeLessThan(1e-9);
    expect(r.label).toBe('Recta vertical (90°)');
  });
  test('casi horizontal queda horizontal; a 30° se respeta', () => {
    const h = recognize(shake(lineFrom([5, 20], [45, 23])))!;
    expect(h.points[0][1]).toBeCloseTo(h.points[1][1], 9);
    const free = recognize(lineFrom([0, 0], [30, 30 * Math.tan(Math.PI / 6)]))!;
    expect(angleOf(free.points[0], free.points[1])).toBeCloseTo(30, 5);
  });
  test('un círculo tembloroso queda perfecto', () => {
    const raw: Point[] = Array.from({ length: 80 }, (_, i) => {
      const a = (i / 79) * Math.PI * 2 * 1.02;
      const r = 10 + Math.sin(i * 0.9) * 0.6;
      return [30 + r * Math.cos(a), 25 + r * Math.sin(a)];
    });
    const c = recognize(raw)!;
    expect(c.kind).toBe('circulo');
    expect(c.closed).toBe(true);
    const fit = fitCircle(c.points)!;
    expect(fit.err).toBeLessThan(0.005);
    expect(fit.r).toBeCloseTo(10, 0);
    expect(near(c.points[0], c.points[c.points.length - 1])).toBe(true);
  });
  test('un óvalo queda óvalo', () => {
    const raw: Point[] = Array.from({ length: 90 }, (_, i) => {
      const a = (i / 89) * Math.PI * 2;
      return [30 + 18 * Math.cos(a) + Math.sin(i) * 0.3, 25 + 8 * Math.sin(a)];
    });
    expect(recognize(raw)!.kind).toBe('ovalo');
  });
  test('un cuadrado de un solo trazo queda con lados rectos y esquinas suaves', () => {
    const raw = shake([
      ...lineFrom([10, 10], [30, 10.8], 20),
      ...lineFrom([30, 10.8], [30.6, 30], 20).slice(1),
      ...lineFrom([30.6, 30], [10, 29.5], 20).slice(1),
      ...lineFrom([10, 29.5], [10.3, 10.4], 20).slice(1),
    ], 0.2);
    const r = recognize(raw)!;
    expect(r.kind).toBe('esquinas');
    expect(r.label).toMatch(/^Cuadrado/);
    const v = r.vertices!;
    expect(v).toHaveLength(5);
    for (let i = 0; i < 4; i++) {
      const a = Math.abs(angleOf(v[i], v[i + 1])) % 90;
      expect(Math.min(a, 90 - a)).toBeLessThan(1e-6); // cada lado horizontal o vertical
    }
    // Esquinas redondeadas: el tubo no pasa por el vértice.
    expect(Math.min(...r.points.map((p) => Math.hypot(p[0] - v[1][0], p[1] - v[1][1])))).toBeGreaterThan(0.2);
  });
  test('un trozo de curva queda como arco parejo', () => {
    const raw: Point[] = Array.from({ length: 40 }, (_, i) => {
      const a = Math.PI * (0.1 + (0.8 * i) / 39);
      return [30 + 15 * Math.cos(a) + Math.sin(i * 1.3) * 0.15, 40 - 15 * Math.sin(a)];
    });
    const r = recognize(raw)!;
    expect(r.kind).toBe('arco');
    expect(fitCircle(r.points)!.err).toBeLessThan(0.005);
  });
});

describe('unir trazos', () => {
  const snap = 2;
  test('dos rectas del mismo color forman una L de un solo tubo con la esquina suave', () => {
    const first = assistStroke(shake(lineFrom([10, 10], [40, 11])), [], 'verde', 'a', snap)!;
    expect(first.strokes).toHaveLength(1);
    // La segunda empieza un poco lejos de la punta de la primera.
    const second = assistStroke(shake(lineFrom([41, 12], [40.5, 35])), first.strokes, 'verde', 'b', snap)!;
    expect(second.strokes).toHaveLength(1);
    expect(second.label).toMatch(/unida/);
    const pts = second.strokes[0].points;
    expect(pts[0][1]).toBeCloseTo(pts[1][1], 6); // sigue horizontal al empezar
    const last = pts[pts.length - 1];
    const prev = pts[pts.length - 2];
    expect(last[0]).toBeCloseTo(prev[0], 6); // y termina vertical
    // La esquina quedó suave: ningún punto en el vértice exacto.
    const corner = first.strokes[0].points[1];
    expect(Math.min(...pts.map((p) => Math.hypot(p[0] - corner[0], p[1] - corner[1])))).toBeGreaterThan(0.2);
  });
  test('cuatro rectas sueltas cierran un cuadrado de un solo tubo', () => {
    let strokes: NeonStroke[] = [];
    const lines: [Point, Point][] = [
      [[10, 10], [30, 10.5]],
      [[30.8, 11], [30.2, 30]],
      [[29.5, 30.6], [10.5, 30]],
      [[9.6, 29.4], [10.4, 11]],
    ];
    lines.forEach(([a, b], i) => {
      strokes = assistStroke(shake(lineFrom(a, b)), strokes, 'rojo', `s${i}`, snap)!.strokes;
    });
    expect(strokes).toHaveLength(1);
    const pts = strokes[0].points;
    expect(near(pts[0], pts[pts.length - 1], 1e-6)).toBe(true);
  });
  test('de otro color solo se acerca: quedan dos tubos que se tocan', () => {
    const first = assistStroke(lineFrom([10, 10], [40, 10]), [], 'verde', 'a', snap)!;
    const second = assistStroke(lineFrom([41, 11], [41, 35]), first.strokes, 'azul', 'b', snap)!;
    expect(second.strokes).toHaveLength(2);
    const blue = second.strokes.find((s) => s.color === 'azul')!;
    expect(near(blue.points[0], [40, 10], 1e-6)).toBe(true);
  });
  test('un trazo lejos de todo queda solo', () => {
    const first = assistStroke(lineFrom([10, 10], [40, 10]), [], 'verde', 'a', snap)!;
    const second = assistStroke(lineFrom([10, 30], [40, 30]), first.strokes, 'verde', 'b', snap)!;
    expect(second.strokes).toHaveLength(2);
  });
});

describe('guías de alineación', () => {
  test('el cuarto lado de un cuadrado de cuatro rectas queda vertical exacto', () => {
    let strokes: NeonStroke[] = [];
    const lines: [Point, Point][] = [
      [[10, 10], [30, 10.4]],
      [[31, 11], [30.5, 30]],
      [[29.6, 30.5], [11.2, 30.3]],
      [[10.8, 29.5], [10.3, 11]],
    ];
    lines.forEach(([a, b], i) => {
      strokes = assistStroke(lineFrom(a, b), strokes, 'rojo', `s${i}`, 2)!.strokes;
    });
    expect(strokes).toHaveLength(1);
    const pts = strokes[0].points;
    const ys = pts.map((p) => p[1]);
    const midY = (Math.min(...ys) + Math.max(...ys)) / 2;
    const top = pts.filter((p) => p[1] < midY - 3);
    const bottom = pts.filter((p) => p[1] > midY + 3);
    // Lado izquierdo y derecho verticales: el mismo x arriba y abajo.
    expect(Math.min(...top.map((p) => p[0]))).toBeCloseTo(Math.min(...bottom.map((p) => p[0])), 6);
    expect(Math.max(...top.map((p) => p[0]))).toBeCloseTo(Math.max(...bottom.map((p) => p[0])), 6);
  });
});

describe('esquinas proporcionales', () => {
  test('un cuadrado de 25 cm hecho con cuatro líneas tiene esquinas de unos 3,75 cm', () => {
    let strokes: NeonStroke[] = [];
    const sq: Point[] = [[10, 10], [35, 10], [35, 35], [10, 35]];
    for (let i = 0; i < 4; i++) {
      const r = assistStroke([sq[i], sq[(i + 1) % 4]], strokes, 'blanco-frio', `s${i}`, 1.5)!;
      strokes = r.strokes;
    }
    expect(strokes).toHaveLength(1);
    const pts = strokes[0].points;
    // Cada esquina queda redondeada: ningún punto del tubo llega a menos de ~1 cm de la esquina viva.
    for (const [cx, cy] of sq) {
      const d = Math.min(...pts.map(([x, y]) => Math.hypot(x - cx, y - cy)));
      expect(d).toBeGreaterThan(0.9);
      expect(d).toBeLessThan(1.4);
    }
  });
});

import { describe, expect, test } from 'vitest';
import { buildSign } from '../../utils/neon/assistant';
import { designBounds } from '../../utils/neon/geometry';
import { emptyDesign } from '../../utils/neon/colors';
import { parseDesign } from '../../utils/neon/storage';
import type { Point } from '../../utils/neon/types';

const circle = (r: number): Point[] => Array.from({ length: 33 }, (_, i) => [50 + r * Math.cos((i / 32) * Math.PI * 2), 50 + r * Math.sin((i / 32) * Math.PI * 2)] as Point);

const inside = (d: { strokes: { points: Point[] }[]; texts: unknown[] }, W: number, H: number) => {
  const b = designBounds({ ...emptyDesign(), widthCm: W, heightCm: H, ...(d as object) } as never)!;
  expect(b.minX).toBeGreaterThanOrEqual(0);
  expect(b.minY).toBeGreaterThanOrEqual(0);
  expect(b.maxX).toBeLessThanOrEqual(W);
  expect(b.maxY).toBeLessThanOrEqual(H);
  return b;
};

describe('buildSign', () => {
  test('logo arriba y dos renglones abajo, todo dentro del cartel', () => {
    const out = buildSign({ widthCm: 80, heightCm: 60, logos: [{ paths: [circle(40)], color: 'rojo' }], lines: ['Hamburguesas', 'La 10'], style: 'recta', color: 'amarillo', layout: 'arriba' });
    expect(out.strokes.length).toBe(1);
    expect(out.texts.map((t) => t.content)).toEqual(['Hamburguesas', 'La 10']);
    inside(out, 80, 60);
    const logoBottom = Math.max(...out.strokes[0].points.map((p) => p[1]));
    expect(out.texts[0].y).toBeGreaterThan(logoBottom);
  });
  test('logo a la izquierda: el texto empieza a su derecha', () => {
    const out = buildSign({ widthCm: 120, heightCm: 40, logos: [{ paths: [circle(40)], color: 'rojo' }], lines: ['Pizza'], style: 'cursiva', color: 'verde', layout: 'izquierda' });
    const logoRight = Math.max(...out.strokes[0].points.map((p) => p[0]));
    inside(out, 120, 40);
    expect(out.texts[0].x).toBeGreaterThan(logoRight - 1);
  });
  test('solo texto: ocupa el cartel; renglones vacíos se ignoran', () => {
    const out = buildSign({ widthCm: 80, heightCm: 50, logos: [], lines: ['', 'ABIERTO', '  '], style: 'recta', color: 'rojo', layout: 'arriba' });
    expect(out.texts).toHaveLength(1);
    const b = inside(out, 80, 50);
    expect(b.maxX - b.minX).toBeGreaterThan(50);
  });
  test('varios logos van uno al lado del otro y el resultado se puede guardar', () => {
    const out = buildSign({ widthCm: 100, heightCm: 50, logos: [{ paths: [circle(40)], color: 'rojo' }, { paths: [circle(40)], color: 'azul' }], lines: [], style: 'recta', color: 'rojo', layout: 'arriba' });
    expect(out.strokes.map((s) => s.color)).toEqual(['rojo', 'azul']);
    const [a, b] = out.strokes.map((s) => Math.max(...s.points.map((p) => p[0])));
    expect(Math.min(...out.strokes[1].points.map((p) => p[0]))).toBeGreaterThan(a);
    expect(b).toBeLessThanOrEqual(100);
    expect(parseDesign(JSON.parse(JSON.stringify({ ...emptyDesign(), ...out })))).not.toBeNull();
  });
  test('la foto de cada logo queda donde está su neón (para imprimirla debajo)', () => {
    // Círculo de radio 40 centrado en (50, 50) dentro de una imagen de 100 x 100 px.
    const out = buildSign({
      widthCm: 80,
      heightCm: 60,
      logos: [{ paths: [circle(40)], color: 'rojo', size: { w: 100, h: 100 } }, { paths: [], color: 'azul', size: { w: 10, h: 10 } }],
      lines: ['Hola'],
      style: 'recta',
      color: 'rojo',
      layout: 'arriba',
    });
    const r = out.logoRects[0]!;
    expect(out.logoRects[1]).toBeNull();
    // El neón (de 10 a 90 px de la imagen) ocupa el 80 % central de la foto, en el mismo lugar.
    const xs = out.strokes[0].points.map((p) => p[0]);
    const ys = out.strokes[0].points.map((p) => p[1]);
    expect(Math.min(...xs)).toBeCloseTo(r.x + r.w * 0.1, 0);
    expect(Math.max(...xs)).toBeCloseTo(r.x + r.w * 0.9, 0);
    expect(Math.min(...ys)).toBeCloseTo(r.y + r.h * 0.1, 0);
    expect(r.w).toBeCloseTo(r.h, 5);
  });
});

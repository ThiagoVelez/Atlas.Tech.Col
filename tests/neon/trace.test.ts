import { describe, expect, test } from 'vitest';
import { fitPaths, joinNear, otsuThreshold, outerOutline, pathsBox, removeBackground, shapeMask, thin, toGray, toMask, traceContours, traceImage, traceSkeleton, type Mask } from '../../utils/neon/trace';
import { pathLength } from '../../utils/neon/geometry';

/** Imagen RGBA blanca con los píxeles de `ink` en negro. */
const image = (w: number, h: number, ink: (x: number, y: number) => boolean) => {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const v = ink(x, y) ? 0 : 255;
      data.set([v, v, v, 255], (y * w + x) * 4);
    }
  return data;
};

const maskOf = (w: number, h: number, ink: (x: number, y: number) => boolean): Mask => {
  const data = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) data[y * w + x] = ink(x, y) ? 1 : 0;
  return { width: w, height: h, data };
};

describe('máscara', () => {
  test('Otsu separa negro y blanco', () => {
    const gray = toGray(image(10, 10, (x) => x < 5), 10, 10);
    const t = otsuThreshold(gray);
    expect(t).toBeGreaterThanOrEqual(0);
    expect(t).toBeLessThan(255);
  });
  test('lo transparente cuenta como fondo blanco', () => {
    expect(toGray(new Uint8ClampedArray([0, 0, 0, 0]), 1, 1)[0]).toBe(255);
  });
  test('fondo oscuro: se invierte solo para que la tinta sea lo claro', () => {
    const gray = toGray(image(20, 20, (x, y) => !(x > 8 && x < 12 && y > 8 && y < 12)), 20, 20);
    const m = toMask(gray, 20, 20);
    expect(m.data.reduce((s, v) => s + v, 0)).toBe(9);
  });
});

describe('contornos', () => {
  test('un cuadrado lleno da un camino cerrado alrededor', () => {
    const paths = traceContours(maskOf(20, 20, (x, y) => x >= 5 && x < 15 && y >= 5 && y < 15));
    expect(paths).toHaveLength(1);
    const p = paths[0];
    expect(p[0]).toEqual(p[p.length - 1]);
    const b = pathsBox(paths)!;
    expect(b.w).toBeCloseTo(10, 0);
    expect(b.h).toBeCloseTo(10, 0);
  });
  test('un anillo da dos contornos (afuera y adentro)', () => {
    const paths = traceContours(maskOf(30, 30, (x, y) => {
      const d = Math.hypot(x - 15, y - 15);
      return d > 6 && d < 11;
    }));
    expect(paths).toHaveLength(2);
  });
});

describe('línea central', () => {
  test('una barra gruesa queda en un solo tramo de un píxel', () => {
    const skel = thin(maskOf(40, 15, (x, y) => x >= 5 && x < 35 && y >= 5 && y < 10));
    const paths = joinNear(traceSkeleton(skel), 1.5);
    expect(paths).toHaveLength(1);
    expect(pathLength(paths[0])).toBeGreaterThan(20);
    for (const [, y] of paths[0]) expect(Math.abs(y - 7.5)).toBeLessThanOrEqual(1.5);
  });
  test('un anillo grueso queda como un solo lazo', () => {
    const skel = thin(maskOf(40, 40, (x, y) => {
      const d = Math.hypot(x - 20, y - 20);
      return d > 10 && d < 14;
    }));
    const paths = joinNear(traceSkeleton(skel), 1.5);
    expect(paths.length).toBeGreaterThanOrEqual(1);
    expect(pathLength(paths[0])).toBeGreaterThan(60);
  });
});

describe('traceImage y fitPaths', () => {
  test('una letra L gruesa en modo centro sale en pocos tubos', () => {
    const w = 60;
    const rgba = image(w, w, (x, y) => (x >= 10 && x < 16 && y >= 10 && y < 50) || (x >= 10 && x < 45 && y >= 44 && y < 50));
    const paths = traceImage(rgba, w, w, { mode: 'centro' });
    expect(paths.length).toBeGreaterThan(0);
    expect(paths.length).toBeLessThanOrEqual(3);
  });
  test('se descartan las motas pequeñas', () => {
    const rgba = image(100, 100, (x, y) => (x >= 20 && x < 80 && y >= 20 && y < 80) || (x === 5 && y === 5));
    const paths = traceImage(rgba, 100, 100, { mode: 'contorno' });
    expect(paths).toHaveLength(1);
  });
  test('fitPaths encaja sin deformar y centrado', () => {
    const out = fitPaths([[[0, 0], [10, 0], [10, 5]]], { x: 0, y: 0, w: 40, h: 40 });
    const b = pathsBox(out)!;
    expect(b.w).toBeCloseTo(40);
    expect(b.h).toBeCloseTo(20);
    expect(b.y).toBeCloseTo(10);
  });
});

describe('neón alrededor de un logo', () => {
  test('el contorno exterior rodea el dibujo con el margen pedido e ignora los huecos', () => {
    // Un escudo: cuadrado con un hueco adentro.
    const m = maskOf(40, 40, (x, y) => x >= 10 && x < 30 && y >= 10 && y < 30 && !(x >= 15 && x < 25 && y >= 15 && y < 25));
    const outline = outerOutline(m, 4)!;
    const b = pathsBox([outline])!;
    expect(b.x).toBeCloseTo(6, 0);
    expect(b.w).toBeCloseTo(28, 0);
    expect(outline[0]).toEqual(outline[outline.length - 1]);
  });
  test('con un margen que se sale de la imagen, el contorno sigue cerrado', () => {
    const outline = outerOutline(maskOf(10, 10, () => true), 5)!;
    const b = pathsBox([outline])!;
    expect(b.x).toBeLessThan(-3);
    expect(b.w).toBeGreaterThan(17);
  });
  test('quitar el fondo deja transparente solo el fondo conectado al borde', () => {
    const rgba = image(20, 20, (x, y) => (x === 5 || x === 14 || y === 5 || y === 14) && x >= 5 && x <= 14 && y >= 5 && y <= 14);
    const out = removeBackground(rgba, 20, 20);
    expect(out[3]).toBe(0);
    // El blanco de adentro del marco no toca el borde: queda opaco.
    expect(out[(10 * 20 + 10) * 4 + 3]).toBe(255);
    expect(shapeMask(out, 20, 20).data[10 * 20 + 10]).toBe(1);
  });
});

describe('openMask', () => {
  test('quita una rayita pegada al borde y deja el cuadrado', async () => {
    const { openMask } = await import('../../utils/neon/trace');
    const w = 30;
    const data = new Uint8Array(w * w);
    for (let y = 5; y < 20; y++) for (let x = 5; x < 20; x++) data[y * w + x] = 1;
    for (let x = 20; x < 28; x++) data[12 * w + x] = 1; // rayita de 1 px
    const out = openMask({ width: w, height: w, data }, 2);
    expect(out.data[12 * w + 25]).toBe(0);
    expect(out.data[12 * w + 12]).toBe(1);
    expect(out.data[5 * w + 5]).toBe(0); // la esquina viva se redondea apenas
    expect(out.data[6 * w + 6]).toBe(1);
  });
});

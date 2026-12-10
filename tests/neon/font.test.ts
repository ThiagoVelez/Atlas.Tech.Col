import { describe, expect, test } from 'vitest';
import { textToPaths } from '../../utils/neon/font';
import type { NeonText } from '../../utils/neon/types';

const t = (content: string, extra: Partial<NeonText> = {}): NeonText => ({
  id: 't',
  content,
  x: 5,
  y: 5,
  sizeCm: 10,
  color: 'rojo',
  style: 'recta',
  ...extra,
});
const flat = (paths: [number, number][][]) => paths.flat();

describe('textToPaths', () => {
  test('HOLA mide lo pedido de alto y empieza en x', () => {
    const pts = flat(textToPaths(t('HOLA')));
    const ys = pts.map((p) => p[1]);
    const h = Math.max(...ys) - Math.min(...ys);
    expect(h).toBeGreaterThan(9);
    expect(h).toBeLessThan(11);
    expect(Math.min(...pts.map((p) => p[0]))).toBeGreaterThanOrEqual(5);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(5);
  });
  test('letras sucesivas avanzan a la derecha', () => {
    const one = flat(textToPaths(t('H')));
    const two = flat(textToPaths(t('HH')));
    expect(Math.max(...two.map((p) => p[0]))).toBeGreaterThan(Math.max(...one.map((p) => p[0])) + 5);
  });
  test('la ñ lleva su virgulilla', () => {
    expect(textToPaths(t('AÑO')).length).toBeGreaterThan(textToPaths(t('ANO')).length);
    expect(textToPaths(t('año')).length).toBeGreaterThan(textToPaths(t('ano')).length);
  });
  test('las vocales con tilde llevan su acento', () => {
    expect(textToPaths(t('PANADERÍA')).length).toBeGreaterThan(textToPaths(t('PANADERIA')).length);
    expect(textToPaths(t('café')).length).toBeGreaterThan(textToPaths(t('cafe')).length);
  });
  test('signos de apertura y diéresis no fallan', () => {
    expect(textToPaths(t('¿Qué?')).length).toBeGreaterThan(0);
    expect(textToPaths(t('¡Sí!')).length).toBeGreaterThan(0);
    expect(textToPaths(t('pingüino')).length).toBeGreaterThan(textToPaths(t('pinguino')).length);
  });
  test('el ¿ queda invertido respecto al ?', () => {
    const q = flat(textToPaths(t('?')));
    const inv = flat(textToPaths(t('¿')));
    // El punto del ? está abajo; en el ¿ queda arriba: el punto más bajo cambia de x.
    const lowest = (pts: [number, number][]) => pts.reduce((a, b) => (b[1] > a[1] ? b : a));
    expect(lowest(q)[0]).not.toBeCloseTo(lowest(inv)[0], 1);
  });
  test('texto vacío y caracteres sin glifo', () => {
    expect(textToPaths(t(''))).toEqual([]);
    expect(() => textToPaths(t('€'))).not.toThrow();
    expect(textToPaths(t('A€B')).length).toBe(textToPaths(t('AB')).length);
  });
  test('cursiva también funciona', () => {
    const pts = flat(textToPaths(t('Hola', { style: 'cursiva' })));
    expect(pts.length).toBeGreaterThan(10);
    expect(pts.some(([x, y]) => Number.isNaN(x) || Number.isNaN(y))).toBe(false);
  });
});

describe('texto suave como neón doblado', () => {
  const maxTurn = (pts: [number, number][]) => {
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
  for (const letra of ['A', 'O', 'R', 'S', 'a', 'e']) {
    test(`la ${letra} no tiene quiebres bruscos`, () => {
      for (const path of textToPaths(t(letra, { sizeCm: 12 }))) expect(maxTurn(path)).toBeLessThan(30);
    });
  }
});

describe('trazos que se tocan forman un solo tubo', () => {
  test('la A: las dos piernas son un tubo, más el travesaño', () => {
    expect(textToPaths(t('A'))).toHaveLength(2);
  });
  test('la M es un solo tubo', () => {
    expect(textToPaths(t('M'))).toHaveLength(1);
  });
  test('la letra conserva su tamaño al redondear', () => {
    const pts = flat(textToPaths(t('M')));
    const ys = pts.map((p) => p[1]);
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(9);
  });
});

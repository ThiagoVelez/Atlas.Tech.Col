import { describe, expect, test } from 'vitest';
import { elementBounds, hitTest, pickElement, removeElement, scaleElement, translateElement } from '../../utils/neon/edit';
import { emptyDesign } from '../../utils/neon/colors';
import type { NeonDesign } from '../../utils/neon/types';

const d: NeonDesign = {
  ...emptyDesign(),
  strokes: [
    { id: 'a', color: 'rojo', points: [[10, 10], [30, 10]] },
    { id: 'b', color: 'azul', points: [[10, 40], [30, 40]] },
  ],
  texts: [{ id: 't', content: 'H', x: 50, y: 10, sizeCm: 10, color: 'verde', style: 'recta' }],
};

describe('edición del tablero', () => {
  test('hitTest elige el elemento más cercano dentro de la tolerancia', () => {
    expect(hitTest(d, [20, 11], 2)).toBe('a');
    expect(hitTest(d, [20, 39], 2)).toBe('b');
    expect(hitTest(d, [20, 25], 2)).toBeNull();
    expect(hitTest(d, [52, 15], 2)).toBe('t');
  });
  test('translateElement mueve solo ese elemento', () => {
    const m = translateElement(d, 'a', 5, -2);
    expect(m.strokes[0].points).toEqual([[15, 8], [35, 8]]);
    expect(m.strokes[1]).toBe(d.strokes[1]);
    expect(translateElement(d, 't', 1, 1).texts[0]).toMatchObject({ x: 51, y: 11 });
  });
  test('scaleElement escala desde un origen', () => {
    const s = scaleElement(d, 'a', 2, [10, 10]);
    expect(s.strokes[0].points).toEqual([[10, 10], [50, 10]]);
    const t = scaleElement(d, 't', 0.5, [50, 10]);
    expect(t.texts[0]).toMatchObject({ x: 50, y: 10, sizeCm: 5 });
  });
  test('scaleElement no deja tamaños absurdos', () => {
    expect(scaleElement(d, 't', 0, [50, 10]).texts[0].sizeCm).toBeGreaterThanOrEqual(1);
  });
  test('removeElement', () => {
    expect(removeElement(d, 'a').strokes.map((s) => s.id)).toEqual(['b']);
    expect(removeElement(d, 't').texts).toEqual([]);
  });
  test('elementBounds', () => {
    expect(elementBounds(d, 'a')).toEqual({ minX: 10, minY: 10, maxX: 30, maxY: 10 });
    expect(elementBounds(d, 'zzz')).toBeNull();
  });
});

describe('agarrar elementos para moverlos', () => {
  const d: NeonDesign = {
    ...emptyDesign(),
    widthCm: 100,
    heightCm: 60,
    strokes: [{ id: 'marco', color: 'rojo', points: [[5, 5], [95, 5], [95, 55], [5, 55], [5, 5]] }],
    icons: [{ id: 'salchicha', icon: 'sausage', x: 40, y: 20, sizeCm: 20, color: 'naranja' }],
  };
  test('dentro del área de un ícono, lejos de su línea, lo agarra', () => {
    expect(hitTest(d, [50, 30], 1)).not.toBe('salchicha');
    expect(pickElement(d, [50, 30], 1)).toBe('salchicha');
  });
  test('si varios contienen el punto, gana el más pequeño', () => {
    expect(pickElement(d, [45, 25], 1)).toBe('salchicha');
    expect(pickElement(d, [20, 30], 1)).toBe('marco');
  });
  test('sobre la línea gana el elemento tocado', () => {
    expect(pickElement(d, [95, 30], 1)).toBe('marco');
  });
  test('fuera de todo, nada', () => {
    expect(pickElement(d, [99, 59], 1)).toBeNull();
  });
});

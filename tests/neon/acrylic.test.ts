import { describe, expect, test } from 'vitest';
import {
  acrylicLabel,
  acrylicMargin,
  acrylicRect,
  acrylicShape,
  acrylicSizeLabel,
  centerDesign,
  keepMounting,
  silhouetteWidthCm,
} from '../../utils/neon/acrylic';
import { emptyDesign } from '../../utils/neon/colors';
import { designBounds } from '../../utils/neon/geometry';
import type { NeonDesign } from '../../utils/neon/types';

const line = (x1: number, y1: number, x2: number, y2: number): NeonDesign => ({
  ...emptyDesign(),
  widthCm: 80,
  heightCm: 50,
  strokes: [{ id: 's', color: 'rojo', points: [[x1, y1], [x2, y2]] }],
});

describe('forma del acrílico', () => {
  test('por defecto es el tablero completo con margen de 3 cm', () => {
    expect(acrylicShape(emptyDesign())).toBe('tablero');
    expect(acrylicMargin(emptyDesign())).toBe(3);
  });
  test('el margen queda entre 2 y 5 cm', () => {
    expect(acrylicMargin({ ...emptyDesign(), acrylicMarginCm: 0 })).toBe(2);
    expect(acrylicMargin({ ...emptyDesign(), acrylicMarginCm: 9 })).toBe(5);
    expect(acrylicMargin({ ...emptyDesign(), acrylicMarginCm: 4 })).toBe(4);
  });
  test('tablero completo ocupa todo el cartel', () => {
    expect(acrylicRect(line(10, 10, 30, 10))).toEqual({ x: 0, y: 0, w: 80, h: 50 });
  });
  test('ajustado rodea el neón con el margen más el medio ancho del tubo', () => {
    const d = { ...line(10, 20, 30, 20), acrylicShape: 'ajustado' as const, acrylicMarginCm: 2 };
    expect(acrylicRect(d)).toEqual({ x: 7.5, y: 17.5, w: 25, h: 5 });
  });
  test('sin neón, el ajustado vuelve al tablero completo', () => {
    expect(acrylicRect({ ...emptyDesign(), acrylicShape: 'ajustado' })).toEqual({ x: 0, y: 0, w: 80, h: 50 });
  });
  test('la silueta se traza con el doble del margen más el tubo', () => {
    expect(silhouetteWidthCm({ ...emptyDesign(), acrylicMarginCm: 3 })).toBe(7);
  });
  test('texto del PDF según la forma', () => {
    expect(acrylicLabel({ ...line(10, 20, 30, 20), acrylic: false })).toBe('Sin acrílico, directo a la pared');
    expect(acrylicLabel(line(10, 20, 30, 20))).toBe('Acrílico transparente del tamaño del cartel');
    expect(acrylicLabel({ ...line(10, 20, 30, 20), acrylicShape: 'ajustado', acrylicMarginCm: 2 })).toBe('Acrílico ajustado a las letras, 2 cm de margen');
    expect(acrylicLabel({ ...line(10, 20, 30, 20), acrylicShape: 'silueta', acrylicMarginCm: 2 })).toBe('Acrílico con la silueta de las letras, 2 cm de margen');
  });
  test('medida de la lámina para el PDF', () => {
    expect(acrylicSizeLabel({ ...line(10, 20, 30, 20), acrylic: false })).toBeNull();
    expect(acrylicSizeLabel(line(10, 20, 30, 20))).toBe('80 x 50 cm');
    expect(acrylicSizeLabel({ ...line(10, 20, 30, 20), acrylicShape: 'silueta', acrylicMarginCm: 2 })).toBe('25 x 5 cm');
  });
});

describe('centrar el diseño', () => {
  test('mueve trazos y textos para que el neón quede en el centro', () => {
    const d: NeonDesign = {
      ...line(0, 0, 20, 10),
      texts: [{ id: 't', content: 'A', x: 5, y: 2, sizeCm: 5, color: 'azul', style: 'recta' }],
    };
    const c = centerDesign(d);
    const b = designBounds(c)!;
    expect((b.minX + b.maxX) / 2).toBeCloseTo(40, 5);
    expect((b.minY + b.maxY) / 2).toBeCloseTo(25, 5);
    const before = designBounds(d)!;
    const dx = b.minX - before.minX;
    expect(c.texts[0].x).toBeCloseTo(5 + dx, 5);
  });
  test('un diseño vacío no cambia', () => {
    const d = emptyDesign();
    expect(centerDesign(d)).toBe(d);
  });
});

describe('conservar el montaje', () => {
  test('un diseño nuevo (de Esmeralda) mantiene el acrílico elegido', () => {
    const before: NeonDesign = { ...emptyDesign(), acrylic: true, acrylicShape: 'silueta', acrylicMarginCm: 4 };
    const next = keepMounting(before, line(1, 1, 5, 5));
    expect(next).toMatchObject({ acrylic: true, acrylicShape: 'silueta', acrylicMarginCm: 4 });
    expect(next.strokes).toHaveLength(1);
  });
  test('sin ajustes previos no agrega campos', () => {
    expect(keepMounting(emptyDesign(), line(1, 1, 5, 5))).toEqual(line(1, 1, 5, 5));
  });
});

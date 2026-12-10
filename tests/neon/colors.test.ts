import { describe, expect, test } from 'vitest';
import { NEON_COLORS, clampWidth, colorHex, emptyDesign, isNeonColor } from '../../utils/neon/colors';

describe('colores de neón', () => {
  test('diez colores con sus ids y hex', () => {
    expect(NEON_COLORS.map((c) => [c.id, c.hex])).toEqual([
      ['blanco-frio', '#f2f7ff'],
      ['blanco-calido', '#ffe6b8'],
      ['rojo', '#ff2a2a'],
      ['rosado', '#ff4fd8'],
      ['naranja', '#ff7a1a'],
      ['amarillo', '#ffe11a'],
      ['verde', '#2bff6a'],
      ['azul-hielo', '#6fe8ff'],
      ['azul', '#2a6bff'],
      ['morado', '#a74bff'],
    ]);
    expect(NEON_COLORS.find((c) => c.id === 'blanco-frio')?.label).toBe('Blanco frío');
  });
  test('isNeonColor solo acepta ids de la paleta', () => {
    expect(isNeonColor('rojo')).toBe(true);
    expect(isNeonColor('fucsia')).toBe(false);
    expect(isNeonColor(3)).toBe(false);
  });
  test('colorHex', () => {
    expect(colorHex('azul')).toBe('#2a6bff');
  });
});

describe('diseño vacío y ancho', () => {
  test('emptyDesign', () => {
    expect(emptyDesign()).toEqual({ version: 1, widthCm: 80, heightCm: 50, wallId: 'ladrillo', strokes: [], texts: [] });
    expect(emptyDesign('negra').wallId).toBe('negra');
  });
  test('clampWidth', () => {
    expect(clampWidth(5)).toBe(20);
    expect(clampWidth(999)).toBe(300);
    expect(clampWidth(NaN)).toBe(80);
    expect(clampWidth(80.6)).toBe(81);
  });
});

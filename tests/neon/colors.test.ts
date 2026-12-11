import { describe, expect, test } from 'vitest';
import { NEON_COLORS, clampWidth, colorHex, emptyDesign, isNeonColor } from '../../utils/neon/colors';

describe('colores de neón', () => {
  test('diez colores con sus ids y hex', () => {
    expect(NEON_COLORS.map((c) => [c.id, c.label, c.hex])).toEqual([
      ['rojo', 'Rojo', '#ff2a2a'],
      ['morado', 'Morado', '#b98cff'],
      ['rosado', 'Fucsia', '#ff6fd0'],
      ['azul', 'Azul', '#1e6bff'],
      ['azul-hielo', 'Azul hielo', '#8fb0ff'],
      ['verde', 'Verde', '#3dff78'],
      ['naranja', 'Naranja', '#ff5f3d'],
      ['amarillo', 'Amarillo', '#f7ec2a'],
      ['blanco-frio', 'Blanco', '#f2f7ff'],
      ['blanco-calido', 'Cálido', '#ffd88a'],
    ]);
  });
  test('isNeonColor solo acepta ids de la paleta', () => {
    expect(isNeonColor('rojo')).toBe(true);
    expect(isNeonColor('fucsia')).toBe(false); // el Fucsia se guarda como 'rosado'
    expect(isNeonColor(3)).toBe(false);
  });
  test('colorHex', () => {
    expect(colorHex('azul')).toBe('#1e6bff');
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

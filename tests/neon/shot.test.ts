import { describe, expect, test } from 'vitest';
import { SHOT_ASPECT, captureDistance, shotCrop } from '../../utils/neon/shot';

const visible = (d: number, fov: number) => 2 * d * Math.tan(((fov / 2) * Math.PI) / 180);

describe('fotos del PDF', () => {
  test('en celular (vista vertical) la foto sale apaisada 3:2 y centrada', () => {
    const c = shotCrop(800, 1200);
    expect(c.w / c.h).toBeCloseTo(SHOT_ASPECT, 2);
    expect(c.w).toBe(800);
    expect(c.y).toBe(Math.round((1200 - c.h) / 2));
  });

  test('en computador (vista ancha) recorta los lados', () => {
    const c = shotCrop(2000, 1000);
    expect(c).toMatchObject({ w: 1500, h: 1000, x: 250, y: 0 });
  });

  test('el cartel ancho ocupa la fracción pedida del ancho', () => {
    const d = captureDistance(160, 40, 1.5, 0.82, 40);
    const height = visible(d, 40);
    expect(160 / (height * 1.5)).toBeCloseTo(0.82, 5);
    expect(40 / height).toBeLessThan(0.82);
  });

  test('en celular el cartel cabe en la franja recortada', () => {
    const c = shotCrop(800, 1200);
    const fill = 0.82;
    const d = Math.max(captureDistance(100, 100, c.fitAspect, fill, 40), captureDistance(0, 100 / c.fitHeight, 1, fill, 40));
    const fullH = visible(d, 40);
    const fullW = fullH * c.fitAspect;
    expect(100 / fullW).toBeLessThanOrEqual(fill + 1e-9);
    expect(100 / (fullH * c.fitHeight)).toBeLessThanOrEqual(fill + 1e-9);
  });
});

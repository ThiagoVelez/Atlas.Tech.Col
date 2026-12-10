import { existsSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { WALLS, wallById } from '../../utils/neon/walls';

// Estuco, baldosa y fachada pintada vuelven cuando se puedan descargar sus fotos (Wikimedia limitó las descargas).
const IDS = ['ladrillo', 'muro-verde', 'blanca', 'negra', 'madera', 'concreto'];

describe('paredes', () => {
  test('seis materiales con foto, en orden', () => {
    expect(WALLS.map((w) => w.id)).toEqual(IDS);
  });
  test('cada pared tiene créditos completos y valores de luz válidos', () => {
    for (const w of WALLS) {
      for (const v of Object.values(w.credit)) expect(v.trim()).not.toBe('');
      expect(w.reflect).toBeGreaterThanOrEqual(0);
      expect(w.reflect).toBeLessThanOrEqual(1);
      expect(w.gloss).toBeGreaterThanOrEqual(0);
      expect(w.gloss).toBeLessThanOrEqual(1);
      expect(w.widthCm).toBeGreaterThan(0);
    }
  });
  test('la pared blanca refleja más que la negra y el muro verde', () => {
    const r = (id: string) => wallById(id).reflect;
    expect(r('blanca')).toBeGreaterThan(r('negra'));
    expect(r('blanca')).toBeGreaterThan(r('muro-verde'));
  });
  test('id desconocido: ladrillo', () => {
    expect(wallById('nada').id).toBe('ladrillo');
  });
  test('las fotos existen en public/', () => {
    for (const w of WALLS) {
      expect(existsSync(`public${w.src}`), w.src).toBe(true);
      expect(existsSync(`public${w.thumb}`), w.thumb).toBe(true);
    }
  });
});

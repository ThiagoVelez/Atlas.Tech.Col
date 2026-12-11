import { existsSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { FEATURED_WALL_COUNT, WALLS, searchWalls, wallById } from '../../utils/neon/walls';

const IDS = ['ladrillo', 'muro-verde', 'blanca', 'negra', 'madera', 'concreto', 'estuco', 'baldosa', 'fachada-color'];

describe('paredes', () => {
  test('las nueve de siempre primero y cientos de texturas de ambientCG después', () => {
    expect(WALLS.slice(0, FEATURED_WALL_COUNT).map((w) => w.id)).toEqual(IDS);
    expect(WALLS.length).toBeGreaterThan(500);
    expect(new Set(WALLS.map((w) => w.id)).size).toBe(WALLS.length);
  });
  test('buscar por color o material, en femenino o plural', () => {
    const blancas = searchWalls('blanca');
    expect(blancas[0].id).toBe('blanca');
    expect(blancas.length).toBeGreaterThan(20);
    const kinds = new Set(blancas.map((w) => w.keywords.split(' ')[0]));
    expect(kinds.size).toBeGreaterThan(3); // estuco, baldosa, madera, ladrillo...
    expect(searchWalls('ladrillos').length).toBeGreaterThan(50);
    expect(searchWalls('madera blanco').every((w) => /madera/.test(w.keywords) && /blanc/.test(w.keywords + w.label))).toBe(true);
    expect(searchWalls('zzzz')).toEqual([]);
    expect(searchWalls('')).toHaveLength(WALLS.length);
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

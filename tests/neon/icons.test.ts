import { describe, expect, test } from 'vitest';
import { ICON_CATALOG } from '../../utils/neon/iconCatalog';
import { iconLabel, iconPaths, iconUnitPaths, isIconId, searchIcons } from '../../utils/neon/icons';
import type { NeonIcon } from '../../utils/neon/types';

describe('catálogo de íconos', () => {
  test('tiene unos 300 íconos con nombre en español', () => {
    expect(ICON_CATALOG.length).toBeGreaterThanOrEqual(300);
    for (const i of ICON_CATALOG) expect(i.label.length).toBeGreaterThan(1);
  });
  test('todos se convierten en trazos dentro de su cuadro de 24', () => {
    for (const { id } of ICON_CATALOG) {
      const paths = iconUnitPaths(id);
      expect(paths.length, id).toBeGreaterThan(0);
      for (const p of paths) {
        expect(p.length, id).toBeGreaterThanOrEqual(2);
        for (const [x, y] of p) {
          expect(x, id).toBeGreaterThan(-1);
          expect(x, id).toBeLessThan(25);
          expect(y, id).toBeGreaterThan(-1);
          expect(y, id).toBeLessThan(25);
        }
      }
    }
  });
  test('ids conocidos y desconocidos', () => {
    expect(isIconId('coffee')).toBe(true);
    expect(isIconId('no-existe')).toBe(false);
    expect(isIconId(5)).toBe(false);
    expect(iconLabel('coffee')).toBe('taza de café');
  });
});

describe('búsqueda', () => {
  test('sin tildes ni mayúsculas, por nombre o palabra clave', () => {
    expect(searchIcons('CAFÉ')[0].id).toBe('coffee');
    expect(searchIcons('perro caliente').map((i) => i.id)).toContain('sausage');
    expect(searchIcons('peluqueria').map((i) => i.id)).toContain('scissors');
  });
  test('vacía devuelve todo el catálogo; sin resultados, lista vacía', () => {
    expect(searchIcons('  ')).toHaveLength(ICON_CATALOG.length);
    expect(searchIcons('zzzzqqq')).toEqual([]);
  });
});

describe('ícono colocado en el cartel', () => {
  const icon: NeonIcon = { id: 'i1', icon: 'heart', x: 10, y: 20, sizeCm: 24, color: 'rojo' };
  test('se escala al tamaño y se mueve a su posición', () => {
    const pts = iconPaths(icon).flat();
    expect(pts.length).toBeGreaterThan(10);
    for (const [x, y] of pts) {
      expect(x).toBeGreaterThanOrEqual(9.5);
      expect(x).toBeLessThanOrEqual(34.5);
      expect(y).toBeGreaterThanOrEqual(19.5);
      expect(y).toBeLessThanOrEqual(44.5);
    }
  });
  test('un ícono desconocido no dibuja nada', () => {
    expect(iconPaths({ ...icon, icon: 'no-existe' })).toEqual([]);
  });
});

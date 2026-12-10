import { describe, expect, test } from 'vitest';
import { centerDesign } from '../../utils/neon/acrylic';
import { emptyDesign, isDesignEmpty } from '../../utils/neon/colors';
import { elementBounds, hitTest, removeElement, scaleElement, translateElement } from '../../utils/neon/edit';
import { designBounds, designPaths, metersByColor } from '../../utils/neon/geometry';
import { parseDesign } from '../../utils/neon/storage';
import type { NeonDesign } from '../../utils/neon/types';

const withIcon: NeonDesign = {
  ...emptyDesign(),
  widthCm: 80,
  heightCm: 50,
  icons: [{ id: 'c1', icon: 'coffee', x: 0, y: 0, sizeCm: 24, color: 'blanco-calido' }],
};

describe('íconos como elementos del cartel', () => {
  test('cuentan como neón: caminos, metros y medidas', () => {
    expect(designPaths(withIcon).length).toBeGreaterThan(2);
    expect(designPaths(withIcon).every((p) => p.color === 'blanco-calido')).toBe(true);
    expect(metersByColor(withIcon)[0].meters).toBeGreaterThan(0.5);
    const b = designBounds(withIcon)!;
    expect(b.maxX).toBeLessThanOrEqual(24.5);
  });
  test('se seleccionan, mueven, escalan y borran', () => {
    const b = elementBounds(withIcon, 'c1')!;
    expect(hitTest(withIcon, [b.minX, (b.minY + b.maxY) / 2], 2)).toBe('c1');
    const moved = translateElement(withIcon, 'c1', 10, 5).icons![0];
    expect([moved.x, moved.y]).toEqual([10, 5]);
    const scaled = scaleElement(withIcon, 'c1', 2, [0, 0]).icons![0];
    expect(scaled.sizeCm).toBe(48);
    expect(removeElement(withIcon, 'c1').icons).toEqual([]);
  });
  test('centrar el diseño también mueve los íconos', () => {
    const b = designBounds(centerDesign(withIcon))!;
    expect((b.minX + b.maxX) / 2).toBeCloseTo(40, 5);
    expect((b.minY + b.maxY) / 2).toBeCloseTo(25, 5);
  });
  test('se guardan y se descartan los que no son del catálogo', () => {
    const d = parseDesign({
      ...withIcon,
      icons: [...withIcon.icons!, { id: 'x', icon: 'no-existe', x: 0, y: 0, sizeCm: 5, color: 'rojo' }, { id: 'y', icon: 'heart', x: 0, y: 0, sizeCm: 'grande', color: 'rojo' }],
    })!;
    expect(d.icons).toEqual(withIcon.icons);
  });
  test('diseños anteriores a los íconos se siguen cargando', () => {
    const { icons: _ignored, ...old } = withIcon;
    expect(parseDesign(old)).not.toBeNull();
  });
});

describe('cartel vacío', () => {
  test('un cartel solo con íconos no está vacío', () => {
    expect(isDesignEmpty(emptyDesign())).toBe(true);
    expect(isDesignEmpty(withIcon)).toBe(false);
    expect(isDesignEmpty({ ...emptyDesign(), icons: [] })).toBe(true);
  });
});

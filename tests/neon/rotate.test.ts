import { describe, expect, test } from 'vitest';
import { elementBounds, elementRotation, rotateElement } from '../../utils/neon/edit';
import { emptyDesign } from '../../utils/neon/colors';
import { normalizeDeg, snapAngle } from '../../utils/neon/rotate';
import { parseDesign } from '../../utils/neon/storage';
import type { NeonDesign } from '../../utils/neon/types';

const d: NeonDesign = {
  ...emptyDesign(),
  strokes: [{ id: 'a', color: 'rojo', points: [[10, 10], [30, 10]] }],
  texts: [{ id: 't', content: 'HOLA', x: 50, y: 10, sizeCm: 10, color: 'verde', style: 'recta' }],
  icons: [{ id: 'i', icon: 'coffee', x: 0, y: 50, sizeCm: 20, color: 'rosado' }],
};

describe('giro en Neón', () => {
  test('normaliza a -180..180', () => {
    expect(normalizeDeg(190)).toBe(-170);
    expect(normalizeDeg(-180)).toBe(180);
    expect(normalizeDeg('x')).toBe(0);
  });

  test('se imanta a 15° cerca y con Shift', () => {
    expect(snapAngle(43, false)).toBe(45);
    expect(snapAngle(38, false)).toBe(38);
    expect(snapAngle(38, true)).toBe(45);
  });

  test('un trazo gira sus puntos alrededor de su centro', () => {
    const r = rotateElement(d, 'a', 90);
    const b = elementBounds(r, 'a')!;
    expect(b.minX).toBeCloseTo(20);
    expect(b.maxX).toBeCloseTo(20);
    expect(b.minY).toBeCloseTo(0);
    expect(b.maxY).toBeCloseTo(20);
  });

  test('el texto guarda su giro y vuelve a recto', () => {
    const before = elementBounds(d, 't')!;
    const r = rotateElement(d, 't', 90);
    expect(elementRotation(r, 't')).toBe(90);
    const b = elementBounds(r, 't')!;
    // Girado 90°, lo ancho queda alto, con el mismo centro.
    expect(b.maxY - b.minY).toBeCloseTo(before.maxX - before.minX, 0);
    expect((b.minX + b.maxX) / 2).toBeCloseTo((before.minX + before.maxX) / 2, 0);
    const back = rotateElement(r, 't', -90);
    expect(back.texts[0].rotation).toBeUndefined();
  });

  test('el ícono gira alrededor del centro de su cuadrado', () => {
    const r = rotateElement(d, 'i', 45);
    expect(r.icons![0].rotation).toBe(45);
    expect(r.icons![0].x).toBe(0);
  });

  test('el giro se guarda y se valida', () => {
    const r = rotateElement(rotateElement(d, 't', 30), 'i', -60);
    const parsed = parseDesign(JSON.parse(JSON.stringify(r)))!;
    expect(parsed.texts[0].rotation).toBe(30);
    expect(parsed.icons![0].rotation).toBe(-60);
    const bad = parseDesign({ ...JSON.parse(JSON.stringify(d)), texts: [{ ...d.texts[0], rotation: 'mucho' }] })!;
    expect(bad.texts[0].rotation).toBeUndefined();
  });
});

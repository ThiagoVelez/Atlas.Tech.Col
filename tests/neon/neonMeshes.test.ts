import { describe, expect, test } from 'vitest';
import {
  ACRYLIC_GAP_M,
  NIGHT_GLOW_MAX,
  NIGHT_LIGHT_MAX,
  TUBE_RADIUS_M,
  TUBE_Z_M,
  acrylicSize,
  buildTubeSpecs,
  nightLightLevels,
} from '../../components/tools/neon/neonMeshes';
import { emptyDesign } from '../../utils/neon/colors';
import type { NeonColorId, NeonDesign } from '../../utils/neon/types';

const board = (strokes: NeonDesign['strokes']): NeonDesign => ({ ...emptyDesign(), widthCm: 100, heightCm: 60, strokes });

describe('tubos 3D', () => {
  test('diseño vacío y trazo de un punto: sin tubos', () => {
    expect(buildTubeSpecs(emptyDesign())).toEqual([]);
    expect(buildTubeSpecs(board([{ id: 'a', color: 'rojo', points: [[3, 3]] }]))).toEqual([]);
    expect(buildTubeSpecs(board([{ id: 'a', color: 'rojo', points: [[3, 3], [3.2, 3]] }]))).toEqual([]);
  });
  test('el tablero queda centrado en el origen, en metros, con y hacia arriba', () => {
    const [spec] = buildTubeSpecs(board([{ id: 'a', color: 'rojo', points: [[0, 0], [100, 0]] }]));
    expect(spec.points3[0][0]).toBeCloseTo(-0.5);
    expect(spec.points3[spec.points3.length - 1][0]).toBeCloseTo(0.5);
    expect(spec.points3[0][1]).toBeCloseTo(0.3);
    expect(spec.points3[0][2]).toBeCloseTo(TUBE_Z_M);
    expect(spec.segments).toBeGreaterThanOrEqual(100);
  });
  test('el tubo sigue cada punto de las curvas: al menos 2 segmentos por punto', () => {
    const points: [number, number][] = Array.from({ length: 60 }, (_, i) => [10 + Math.cos(i / 10) * 5, 10 + Math.sin(i / 10) * 5]);
    const [spec] = buildTubeSpecs(board([{ id: 'a', color: 'azul', points }]));
    expect(spec.segments).toBeGreaterThanOrEqual(spec.points3.length * 2);
  });
  test('sin NaN y con al menos 8 segmentos', () => {
    const specs = buildTubeSpecs(board([{ id: 'a', color: 'azul', points: [[10, 10], [11, 10]] }]));
    expect(specs[0].segments).toBe(8);
    expect(specs[0].points3.flat().some(Number.isNaN)).toBe(false);
  });
  test('medidas físicas: tubo de 1 cm, acrílico a 3 cm de la pared', () => {
    expect(TUBE_RADIUS_M).toBeCloseTo(0.005);
    expect(ACRYLIC_GAP_M).toBeCloseTo(0.03);
    expect(TUBE_Z_M).toBeCloseTo(0.04);
    expect(acrylicSize(board([]))).toEqual({ w: 1, h: 0.6 });
  });
});

describe('luz nocturna sobre la pared', () => {
  const meters = (list: [string, number][]) => list.map(([color, m]) => ({ color: color as NeonColorId, meters: m }));
  const total = (ls: { intensity: number }[]) => ls.reduce((s, l) => s + l.intensity, 0);

  test('mucho neón de varios colores no supera el tope de luz total', () => {
    const poco = nightLightLevels(meters([['rosado', 0.5]]), 0.35);
    const mucho = nightLightLevels(meters([['rosado', 3], ['azul-hielo', 6], ['amarillo', 4]]), 0.35);
    expect(total(mucho)).toBeGreaterThan(total(poco));
    expect(total(mucho)).toBeLessThanOrEqual(NIGHT_LIGHT_MAX * (0.2 + 0.35) + 1e-9);
  });
  test('la luz se reparte según los metros de cada color', () => {
    const [a, b] = nightLightLevels(meters([['rosado', 3], ['amarillo', 1]]), 0.5);
    expect(a.intensity / b.intensity).toBeCloseTo(3);
    expect(a.glow / b.glow).toBeGreaterThan(1);
  });
  test('una pared que refleja más recibe más luz', () => {
    const m = meters([['rosado', 1]]);
    expect(total(nightLightLevels(m, 0.9))).toBeGreaterThan(total(nightLightLevels(m, 0.15)));
  });
  test('el resplandor plano nunca pasa de su tope', () => {
    for (const l of nightLightLevels(meters([['rosado', 20]]), 1)) expect(l.glow).toBeLessThanOrEqual(NIGHT_GLOW_MAX);
  });
  test('sin neón: sin luces', () => {
    expect(nightLightLevels([], 0.5)).toEqual([]);
  });
});

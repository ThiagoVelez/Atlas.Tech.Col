import { describe, expect, test } from 'vitest';
import { ACRYLIC_GAP_M, TUBE_RADIUS_M, TUBE_Z_M, acrylicSize, buildTubeSpecs } from '../../components/tools/neon/neonMeshes';
import { emptyDesign } from '../../utils/neon/colors';
import type { NeonDesign } from '../../utils/neon/types';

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

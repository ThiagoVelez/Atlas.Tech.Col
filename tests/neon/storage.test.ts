import { describe, expect, test } from 'vitest';
import { STORAGE_KEY, loadDesign, parseDesign, saveDesign } from '../../utils/neon/storage';
import { emptyDesign, hasAcrylic } from '../../utils/neon/colors';
import type { NeonDesign } from '../../utils/neon/types';

const memoryStorage = (failOnSet = false): Storage => {
  const data = new Map<string, string>();
  return {
    get length() {
      return data.size;
    },
    clear: () => data.clear(),
    getItem: (k) => data.get(k) ?? null,
    key: (i) => [...data.keys()][i] ?? null,
    removeItem: (k) => void data.delete(k),
    setItem: (k, v) => {
      if (failOnSet) throw new DOMException('lleno', 'QuotaExceededError');
      data.set(k, v);
    },
  };
};

const sample: NeonDesign = {
  ...emptyDesign('negra'),
  strokes: [{ id: 's1', color: 'rojo', points: [[1, 2], [3, 4]] }],
  texts: [{ id: 't1', content: 'ABIERTO', x: 5, y: 5, sizeCm: 8, color: 'azul', style: 'recta' }],
};

describe('guardado local', () => {
  test('guardar y cargar devuelve el mismo diseño', () => {
    const s = memoryStorage();
    saveDesign(s, sample);
    expect(loadDesign(s)).toEqual(sample);
  });
  test('datos corruptos o de otra versión no se cargan', () => {
    const s = memoryStorage();
    s.setItem(STORAGE_KEY, '{basura');
    expect(loadDesign(s)).toBeNull();
    s.setItem(STORAGE_KEY, JSON.stringify({ ...sample, version: 2 }));
    expect(loadDesign(s)).toBeNull();
    expect(loadDesign(memoryStorage())).toBeNull();
  });
  test('un color fuera de la paleta invalida el diseño', () => {
    expect(parseDesign({ ...sample, strokes: [{ id: 'x', color: 'fucsia', points: [[0, 0], [1, 1]] }] })).toBeNull();
  });
  test('números no finitos o textos muy largos invalidan el diseño', () => {
    expect(parseDesign({ ...sample, strokes: [{ id: 'x', color: 'rojo', points: [[0, 0], [null, 1]] }] })).toBeNull();
    expect(parseDesign({ ...sample, texts: [{ ...sample.texts[0], content: 'x'.repeat(61) }] })).toBeNull();
  });
  test('el ancho se ajusta a los límites', () => {
    expect(parseDesign({ ...sample, widthCm: 5000 })?.widthCm).toBe(300);
  });
  test('si el navegador no tiene espacio, no falla', () => {
    expect(() => saveDesign(memoryStorage(true), sample)).not.toThrow();
  });
});

describe('acrílico', () => {
  test('se guarda si el cartel va sin acrílico', () => {
    const s = memoryStorage();
    saveDesign(s, { ...sample, acrylic: false });
    expect(loadDesign(s)?.acrylic).toBe(false);
  });
  test('diseños guardados antes de la casilla: con acrílico', () => {
    expect(parseDesign({ ...sample })?.acrylic).toBeUndefined();
    expect(hasAcrylic(parseDesign({ ...sample })!)).toBe(true);
  });
  test('se guardan la forma y el margen; valores raros se ignoran', () => {
    const s = memoryStorage();
    saveDesign(s, { ...sample, acrylicShape: 'silueta', acrylicMarginCm: 4 });
    expect(loadDesign(s)).toMatchObject({ acrylicShape: 'silueta', acrylicMarginCm: 4 });
    const raro = parseDesign({ ...sample, acrylicShape: 'circulo', acrylicMarginCm: 'mucho' })!;
    expect(raro.acrylicShape).toBeUndefined();
    expect(raro.acrylicMarginCm).toBeUndefined();
  });
  test('un valor que no es sí/no se ignora', () => {
    expect(hasAcrylic(parseDesign({ ...sample, acrylic: 'no' })!)).toBe(true);
  });
});

import { describe, expect, test } from 'vitest';
import { emptyDesign } from '../../utils/neon/colors';
import { hitPart, paintElement, paintIconParts, paintPart, setTextContent, styleChars } from '../../utils/neon/edit';
import { textToColoredPaths } from '../../utils/neon/font';
import { iconColoredPaths, iconUnitPaths } from '../../utils/neon/icons';
import { metersByColor } from '../../utils/neon/geometry';
import { parseDesign } from '../../utils/neon/storage';
import type { NeonDesign, NeonText } from '../../utils/neon/types';

const text = (content: string, extra: Partial<NeonText> = {}): NeonText => ({
  id: 't1', content, x: 5, y: 5, sizeCm: 10, color: 'rojo', style: 'recta', ...extra,
});

describe('colores y fuentes por letra', () => {
  test('pintar una letra cambia solo esa letra', () => {
    const t = styleChars(text('HOLA'), [1], { color: 'azul' });
    expect(t.charColors).toEqual([null, 'azul']);
    const colors = new Map(textToColoredPaths(t).map((p) => [p.charIndex, p.color]));
    expect(colors.get(0)).toBe('rojo');
    expect(colors.get(1)).toBe('azul');
    expect(colors.get(3)).toBe('rojo');
  });
  test('pintar todas las letras cambia el color del texto y borra los colores por letra', () => {
    const t = styleChars(styleChars(text('HOLA'), [1], { color: 'azul' }), [0, 1, 2, 3], { color: 'verde' });
    expect(t.color).toBe('verde');
    expect(t.charColors).toBeUndefined();
  });
  test('fuente por letra: la letra cambia de forma y el resto no', () => {
    const base = text('AB');
    const t = styleChars(base, [1], { style: 'gotica' });
    expect(t.charStyles).toEqual([null, 'gotica']);
    const a0 = textToColoredPaths(base).filter((p) => p.charIndex === 0);
    const a1 = textToColoredPaths(t).filter((p) => p.charIndex === 0);
    expect(a1).toEqual(a0);
    expect(textToColoredPaths(t).filter((p) => p.charIndex === 1)).not.toEqual(textToColoredPaths(base).filter((p) => p.charIndex === 1));
  });
  test('todas las fuentes dibujan letras', () => {
    for (const style of ['recta', 'cursiva', 'manuscrita', 'elegante', 'clasica', 'gotica'] as const) {
      expect(textToColoredPaths(text('Hamburguesas ñ', { style })).length).toBeGreaterThan(5);
    }
  });
  test('editar el texto conserva el color de las letras que no cambian', () => {
    const t = styleChars(text('PAN'), [2], { color: 'azul' });
    // Se inserta "TA" en medio: la N sigue azul.
    const edited = setTextContent(t, 'PATAN');
    expect(edited.charColors?.[4]).toBe('azul');
    expect(edited.charColors?.[0] ?? null).toBeNull();
    // Se borra la N: ya no queda color propio.
    expect(setTextContent(t, 'PA').charColors).toBeUndefined();
  });
  test('los metros por color cuentan cada letra con su color', () => {
    const t = styleChars(text('HOLA'), [0], { color: 'azul' });
    const d: NeonDesign = { ...emptyDesign(), texts: [t] };
    expect(metersByColor(d).map((m) => m.color).sort()).toEqual(['azul', 'rojo']);
  });
});

describe('partes de un ícono', () => {
  const burger = { id: 'i1', icon: 'hamburguesa-capas', x: 0, y: 0, sizeCm: 48, color: 'blanco-calido' as const };
  test('la hamburguesa por capas tiene sus partes separadas (pan, ajonjolí, lechuga, queso, carne, pan)', () => {
    expect(iconUnitPaths('hamburguesa-capas').length).toBe(8);
  });
  test('pintar una parte solo cambia esa parte', () => {
    const d: NeonDesign = { ...emptyDesign(), icons: [burger] };
    const painted = paintPart(d, { id: 'i1', kind: 'icon', part: 4 }, 'verde');
    const paths = iconColoredPaths(painted.icons![0]);
    expect(paths.find((p) => p.part === 4)!.color).toBe('verde');
    expect(paths.filter((p) => p.color === 'verde')).toHaveLength(1);
  });
  test('tocar el tablero encuentra la parte bajo el dedo', () => {
    const d: NeonDesign = { ...emptyDesign(), icons: [burger] };
    // La carne está en y ≈ 16,4–19 del cuadro de 24 → con 48 cm, en y ≈ 33–38; su borde superior en y = 32,8.
    const hit = hitPart(d, [24, 32.8], 1);
    expect(hit).toMatchObject({ id: 'i1', kind: 'icon' });
    expect(iconColoredPaths(paintPart(d, hit!, 'rojo').icons![0]).find((p) => p.part === hit!.part)!.color).toBe('rojo');
  });
  test('pintar el ícono entero borra los colores por parte', () => {
    const d: NeonDesign = { ...emptyDesign(), icons: [{ ...burger, partColors: [null, 'rojo'] }] };
    expect(paintIconParts(d, 'i1', 'azul').icons![0]).not.toHaveProperty('partColors');
    expect(paintElement(d, 'i1', 'azul').icons![0].color).toBe('azul');
  });
});

describe('guardado', () => {
  test('conserva colores por letra, por parte y la foto base; descarta lo inválido', () => {
    const photo = 'data:image/jpeg;base64,AAAA';
    const d = {
      ...emptyDesign(),
      texts: [{ ...text('HOLA'), charColors: ['azul', 'no-existe', null], charStyles: [null, 'gotica'] }],
      icons: [{ id: 'i1', icon: 'hamburguesa-capas', x: 0, y: 0, sizeCm: 20, color: 'rojo', partColors: [null, 'verde'] }],
      basePhoto: photo,
    };
    const parsed = parseDesign(JSON.parse(JSON.stringify(d)))!;
    expect(parsed.texts[0].charColors).toEqual(['azul', null, null]);
    expect(parsed.texts[0].charStyles).toEqual([null, 'gotica']);
    expect(parsed.icons![0].partColors).toEqual([null, 'verde']);
    expect(parsed.basePhoto).toBe(photo);
    expect(parseDesign({ ...d, basePhoto: 'javascript:alert(1)' })!.basePhoto).toBeUndefined();
  });
});

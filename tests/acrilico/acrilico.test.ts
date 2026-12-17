import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from 'opentype.js';
import { defaultSign, newText } from '../../utils/acrilico/catalog';
import { groupShapes, polysBox, textOutline, type GlyphFont } from '../../utils/acrilico/glyphs';
import { contentPolys, plateOutlines, quoteAreas, signBox, silhouetteOutlines, boxSize } from '../../utils/acrilico/plate';
import { parseSign } from '../../utils/acrilico/storage';
import { SIGN_TEMPLATES } from '../../utils/acrilico/templates';
import { buildAcrylicPdf } from '../../utils/acrilico/reportPdf';
import type { FontId } from '../../utils/acrilico/types';

const load = (file: string): GlyphFont => {
  const buf = readFileSync(file);
  return parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)) as unknown as GlyphFont;
};
const josefin = load('node_modules/@fontsource/josefin-sans/files/josefin-sans-latin-600-normal.woff');
const kaushan = load('node_modules/@fontsource/kaushan-script/files/kaushan-script-latin-400-normal.woff');
const fonts = new Map<FontId, GlyphFont>([
  ['josefin', josefin],
  ['kaushan', kaushan],
]);

describe('letras en vector', () => {
  it('el texto sale con el alto pedido y centrado', () => {
    const o = textOutline(josefin, 'josefin', 'HOLA', 20);
    const b = polysBox(o.polys)!;
    expect(b.maxY - b.minY).toBeCloseTo(20, 5);
    expect((b.minX + b.maxX) / 2).toBeCloseTo(0, 5);
    expect(o.widthCm).toBeGreaterThan(40);
  });
  it('la O tiene su hueco y la A también', () => {
    const shapes = groupShapes(textOutline(josefin, 'josefin', 'OA', 10).polys);
    expect(shapes.length).toBe(2);
    expect(shapes.every((s) => s.holes.length === 1)).toBe(true);
  });
  it('texto vacío no tiene letras', () => {
    expect(textOutline(josefin, 'josefin', '   ', 10).polys).toEqual([]);
  });
});

describe('placa y acrílico a la medida', () => {
  const sign = { ...defaultSign(), texts: [newText({ text: 'Bocado', font: 'kaushan', heightCm: 20 })] };
  it('redonda: el diámetro es el ancho', () => {
    const { w, h } = boxSize(signBox({ ...sign, plate: { ...sign.plate, shape: 'circulo', widthCm: 90 } }, fonts));
    expect(w).toBeCloseTo(90, 0);
    expect(h).toBeCloseTo(90, 0);
  });
  it('ajustada: el texto más el margen a cada lado', () => {
    const text = polysBox(contentPolys(sign, fonts))!;
    const s = { ...sign, plate: { ...sign.plate, shape: 'ajustado' as const, marginCm: 4 } };
    const plate = polysBox(plateOutlines(s, fonts))!;
    expect(plate.maxX - plate.minX).toBeCloseTo(text.maxX - text.minX + 8, 1);
  });
  it('silueta: rodea las letras con el margen y no se mete en ellas', () => {
    const polys = contentPolys(sign, fonts);
    const text = polysBox(polys)!;
    const out = silhouetteOutlines(polys, 3);
    expect(out.length).toBeGreaterThan(0);
    const b = polysBox(out)!;
    expect(b.minX).toBeLessThan(text.minX - 2.3);
    expect(b.maxX).toBeGreaterThan(text.maxX + 2.3);
    expect(b.maxX).toBeLessThan(text.maxX + 4);
  });
  it('dos palabras lejanas: dos piezas de silueta', () => {
    const s = { ...sign, texts: [newText({ text: 'A', font: 'josefin', heightCm: 10, x: -60 }), newText({ text: 'B', font: 'josefin', heightCm: 10, x: 60 })] };
    expect(silhouetteOutlines(contentPolys(s, fonts), 3).length).toBe(2);
  });
  it('sin placa: la medida es la de las letras', () => {
    const s = { ...sign, plate: { ...sign.plate, shape: 'ninguna' as const } };
    expect(plateOutlines(s, fonts)).toEqual([]);
    expect(quoteAreas(s, fonts).plateM2).toBe(0);
    expect(quoteAreas(s, fonts).lettersM2).toBeGreaterThan(0);
  });
});

describe('guardado', () => {
  it('un dato manipulado se corrige o se descarta', () => {
    expect(parseSign(null)).toBeNull();
    const s = parseSign({ texts: [{ id: 'a', text: 'x'.repeat(99), font: 'raro', heightCm: 9999 }], plate: { shape: 'triangulo' }, mounting: 'cohete', wallPhoto: 'javascript:alert(1)' })!;
    expect(s.texts[0].text.length).toBe(40);
    expect(s.texts[0].font).toBe('josefin');
    expect(s.texts[0].heightCm).toBe(150);
    expect(s.plate.shape).toBe('circulo');
    expect(s.mounting).toBe('separadores');
    expect(s.wallPhoto).toBeUndefined();
  });
  it('el color de la imagen se guarda y un valor manipulado se descarta', () => {
    const src = 'data:image/png;base64,iVBORw0KGgo=';
    const logo = { src, x: 0, y: 0, widthCm: 20, aspect: 1, mode: 'impreso', material: 'blanco', thicknessMm: 5 };
    expect(parseSign({ texts: [], logo: { ...logo, tint: '#e11d48' } })!.logo!.tint).toBe('#e11d48');
    expect(parseSign({ texts: [], logo: { ...logo, grayscale: true } })!.logo!.grayscale).toBe(true);
    const bad = parseSign({ texts: [], logo: { ...logo, tint: 'red;background:url(x)', grayscale: 'si' } })!.logo!;
    expect(bad.tint).toBeUndefined();
    expect(bad.grayscale).toBeUndefined();
  });
  it('el giro se guarda normalizado y un valor manipulado se descarta', () => {
    const base = { id: 'a', text: 'Hola', font: 'josefin', heightCm: 10 };
    expect(parseSign({ texts: [{ ...base, rotation: 370 }] })!.texts[0].rotation).toBe(10);
    expect(parseSign({ texts: [{ ...base, rotation: -90 }] })!.texts[0].rotation).toBe(-90);
    expect(parseSign({ texts: [{ ...base, rotation: 0 }] })!.texts[0].rotation).toBeUndefined();
    expect(parseSign({ texts: [{ ...base, rotation: 'mucho' }] })!.texts[0].rotation).toBeUndefined();
  });
  it('las plantillas sobreviven al guardado', () => {
    for (const t of SIGN_TEMPLATES) {
      const sign = t.build('ladrillo');
      expect(parseSign(JSON.parse(JSON.stringify(sign)))).toEqual(sign);
    }
  });
});

describe('PDF', () => {
  const img = { bytes: '\xff\xd8\xff', width: 30, height: 20 };
  it('dos páginas con las vistas y la ficha', async () => {
    const sign = SIGN_TEMPLATES[0].build('ladrillo');
    const blob = buildAcrylicPdf(
      { sign: { ...sign, texts: sign.texts.map((t) => ({ ...t, font: 'kaushan' })) }, fonts, wallLabel: 'Ladrillo', negocio: 'Taller' },
      { dia: img, noche: img, angulo: img, medida: { dia: img, sign } },
    );
    const text = new TextDecoder('latin1').decode(new Uint8Array(await blob.arrayBuffer()));
    expect(text).toContain('/Count 2');
    expect(text).toContain('Retroiluminado');
    expect(text).toContain('/Im3');
  });
  it('sin luz no hay vista de noche', async () => {
    const sign = { ...defaultSign(), texts: [newText({ font: 'josefin' })] };
    const blob = buildAcrylicPdf({ sign, fonts, wallLabel: 'Pared blanca' }, { dia: img, angulo: img });
    const text = new TextDecoder('latin1').decode(new Uint8Array(await blob.arrayBuffer()));
    expect(text).not.toContain('DE NOCHE');
    expect(text).toContain('/Im1 Do');
  });
});

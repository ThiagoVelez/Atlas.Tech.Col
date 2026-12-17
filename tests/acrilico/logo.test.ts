import { describe, expect, it } from 'vitest';
import { defaultSign } from '../../utils/acrilico/catalog';
import { groupShapes, polysBox } from '../../utils/acrilico/glyphs';
import { traceLogoPixels } from '../../utils/acrilico/logoTrace';
import { contentPolys, logoMode, logoOutline, logoShape, quoteAreas } from '../../utils/acrilico/plate';
import { buildAcrylicPdf } from '../../utils/acrilico/reportPdf';
import { parseSign } from '../../utils/acrilico/storage';
import type { AcrylicSign, SignLogo } from '../../utils/acrilico/types';

const PNG = 'data:image/png;base64,iVBORw0KGgo=';

/** Imagen sintética: fondo y un dibujo pintado por `ink(x, y)`. */
const image = (w: number, h: number, ink: (x: number, y: number) => boolean, opts: { transparent?: boolean; bg?: number[]; fg?: number[] } = {}) => {
  const bg = opts.bg ?? [255, 255, 255];
  const fg = opts.fg ?? [20, 20, 20];
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const on = ink(x, y);
      const c = on ? fg : bg;
      data.set([c[0], c[1], c[2], opts.transparent && !on ? 0 : 255], i);
    }
  return data;
};

// Un aro: cuadrado de 120 px con un hueco de 60 px, sobre fondo blanco (como un JPEG).
const ring = (x: number, y: number) => x >= 40 && x < 160 && y >= 50 && y < 170 && !(x >= 70 && x < 130 && y >= 80 && y < 140);

describe('imagen a acrílico', () => {
  it('separa el dibujo del fondo de color, con su hueco', () => {
    const t = traceLogoPixels(image(200, 220, ring), 200, 220);
    expect(t).not.toBeNull();
    const groups = groupShapes(t!.shape);
    expect(groups).toHaveLength(1);
    expect(groups[0].holes).toHaveLength(1);
    // Normalizado: ancho 1 centrado; la silueta es un poco más grande que el dibujo (margen).
    const ob = polysBox(t!.outline)!;
    expect(ob.maxX - ob.minX).toBeCloseTo(1, 1);
    expect((ob.minX + ob.maxX) / 2).toBeCloseTo(0, 1);
    expect(t!.aspect).toBeCloseTo(1, 1);
    const sb = polysBox(t!.shape)!;
    expect(sb.maxX - sb.minX).toBeLessThan(1);
    expect(t!.crop.w).toBeGreaterThan(120);
  });

  it('usa la transparencia de un PNG', () => {
    const disc = (x: number, y: number) => (x - 100) ** 2 + (y - 60) ** 2 < 50 ** 2;
    const t = traceLogoPixels(image(200, 120, disc, { transparent: true, fg: [255, 255, 255] }), 200, 120);
    expect(t).not.toBeNull();
    expect(groupShapes(t!.shape)[0].holes).toHaveLength(0);
  });

  it('dibujo claro sobre fondo oscuro', () => {
    const t = traceLogoPixels(image(200, 220, ring, { bg: [0, 0, 0], fg: [240, 200, 40] }), 200, 220);
    expect(t).not.toBeNull();
    expect(groupShapes(t!.shape)[0].holes).toHaveLength(1);
  });

  it('una imagen sin dibujo distinguible no se corta', () => {
    expect(traceLogoPixels(image(100, 100, () => false), 100, 100)).toBeNull();
  });
});

describe('la imagen en el cartel', () => {
  const traced = traceLogoPixels(image(200, 220, ring), 200, 220)!;
  const logo: SignLogo = { src: PNG, x: 10, y: -5, widthCm: 40, aspect: traced.aspect, mode: 'relieve', material: 'espejo-dorado', thicknessMm: 5, shape: traced.shape, outline: traced.outline };
  const sign: AcrylicSign = { ...defaultSign(), plate: { ...defaultSign().plate, shape: 'silueta' }, texts: [], logo };

  it('se escala y se coloca en cm', () => {
    const b = polysBox(logoOutline(sign))!;
    expect(b.maxX - b.minX).toBeCloseTo(40, 0);
    expect((b.minX + b.maxX) / 2).toBeCloseTo(10, 0);
    expect(polysBox(logoShape(sign))!.maxX - polysBox(logoShape(sign))!.minX).toBeLessThan(40);
  });

  it('el acrílico a la medida sigue la forma de la imagen', () => {
    expect(contentPolys(sign, new Map()).length).toBe(logoShape(sign).length);
    const areas = quoteAreas(sign, new Map());
    expect(areas.logoM2).toBeGreaterThan(0);
    expect(areas.plateM2).toBeGreaterThan(areas.logoM2);
  });

  it('sin placa no se puede imprimir encima: se corta', () => {
    const loose = { ...sign, plate: { ...sign.plate, shape: 'ninguna' as const }, logo: { ...logo, mode: 'impreso' as const } };
    expect(logoMode(loose)).toBe('cortado');
    const noForm = { ...sign, logo: { ...logo, shape: undefined, outline: undefined } };
    expect(logoMode(noForm)).toBe('cortado');
    expect(logoOutline(noForm)[0]).toHaveLength(4);
  });

  it('se guarda y se valida', () => {
    const back = parseSign(JSON.parse(JSON.stringify(sign)))!;
    expect(back.logo?.mode).toBe('relieve');
    expect(back.logo?.material).toBe('espejo-dorado');
    expect(back.logo?.shape?.length).toBe(traced.shape.length);
    // Formas dañadas: la imagen queda, sin formas.
    const bad = parseSign({ ...sign, logo: { ...logo, shape: [[[0, 'x']]] } })!;
    expect(bad.logo?.shape).toBeUndefined();
    // Un logo del formato anterior (solo impreso) sigue abriendo.
    const old = parseSign({ ...sign, logo: { src: PNG, x: 0, y: 0, widthCm: 20, aspect: 1 } })!;
    expect(old.logo?.mode).toBe('impreso');
  });

  it('sale en el PDF', async () => {
    const img = { bytes: '\xff\xd8\xff', width: 30, height: 20 };
    const blob = buildAcrylicPdf({ sign, fonts: new Map(), wallLabel: 'Blanca' }, { dia: img, angulo: img });
    const text = new TextDecoder('latin1').decode(new Uint8Array(await blob.arrayBuffer()));
    expect(text).toContain('Imagen: acr');
    expect(text).toContain('imagen ');
  });
});

describe('giro de la imagen', () => {
  const logo: SignLogo = { src: PNG, x: 10, y: 5, widthCm: 40, aspect: 0.5, mode: 'cortado', material: 'blanco', thicknessMm: 5 };
  const sign = (rotation?: number): AcrylicSign => ({ ...defaultSign('blanca'), texts: [], logo: { ...logo, ...(rotation !== undefined ? { rotation } : {}) } });

  it('a 90° el rectángulo de 40 x 20 pasa a ocupar 20 x 40 alrededor de su centro', () => {
    const b = polysBox(logoOutline(sign(90)))!;
    expect(b.maxX - b.minX).toBeCloseTo(20, 5);
    expect(b.maxY - b.minY).toBeCloseTo(40, 5);
    expect((b.minX + b.maxX) / 2).toBeCloseTo(10, 5);
    expect((b.minY + b.maxY) / 2).toBeCloseTo(5, 5);
  });

  it('girar no cambia el área para cotizar y el PDF dice cuánto va girada', async () => {
    expect(quoteAreas(sign(33), new Map()).logoM2).toBeCloseTo(quoteAreas(sign(), new Map()).logoM2, 3);
    const img = { bytes: '\xff\xd8\xff', width: 30, height: 20 };
    const pdf = buildAcrylicPdf({ sign: sign(-45), fonts: new Map(), wallLabel: 'Blanca' }, { dia: img, angulo: img });
    const text = new TextDecoder('latin1').decode(new Uint8Array(await pdf.arrayBuffer()));
    expect(text).toContain('girado 45');
    expect(text).toContain('izquierda');
  });
});

describe('doble cara y silueta suave', () => {
  it('sin placa no hay doble cara (las caras quedarían una encima de la otra)', async () => {
    const { hasTwoFaces } = await import('../../utils/acrilico/catalog');
    const base = { ...defaultSign('blanca'), mounting: 'bandera' as const, doubleSided: true };
    expect(hasTwoFaces(base)).toBe(true);
    expect(hasTwoFaces({ ...base, plate: { ...base.plate, shape: 'ninguna' } })).toBe(false);
    expect(hasTwoFaces({ ...base, mounting: 'pared' })).toBe(false);
  });

  it('el suavizado redondea las esquinas sin salirse del contorno', async () => {
    const { smoothClosed } = await import('../../utils/acrilico/plate');
    const square = [[0, 0], [10, 0], [10, 10], [0, 10]] as [number, number][];
    const out = smoothClosed(square, 3);
    expect(out.length).toBe(32);
    const b = polysBox([out])!;
    expect(b.minX).toBeGreaterThanOrEqual(0);
    expect(b.maxX).toBeLessThanOrEqual(10);
    // Ninguna esquina queda en punta: el punto más cercano a (0,0) está bien adentro.
    expect(Math.min(...out.map(([x, y]) => Math.hypot(x, y)))).toBeGreaterThan(1.5);
  });
});

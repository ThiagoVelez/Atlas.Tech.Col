import { describe, expect, it } from 'vitest';
import { textArc, textArcCenter, textToPaths, textWidth } from '../../utils/neon/font';
import { addFrame, findRings, fitTextToRing, frameStrokes } from '../../utils/neon/frames';
import { emptyDesign } from '../../utils/neon/colors';
import { scaleElement } from '../../utils/neon/edit';
import { parseDesign } from '../../utils/neon/storage';
import type { NeonDesign, NeonText } from '../../utils/neon/types';

let n = 0;
const id = () => `f${n++}`;
const text = (over: Partial<NeonText> = {}): NeonText => ({ id: 't', content: 'SPICE ON WHEELS', x: 10, y: 10, sizeCm: 6, color: 'rojo', style: 'recta', ...over });

describe('texto en arco', () => {
  it('sin arcCm el texto queda recto', () => {
    expect(textArc(text())).toBeNull();
    const ys = textToPaths(text()).flat().map((p) => p[1]);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(10 - 0.5);
    expect(Math.max(...ys)).toBeLessThanOrEqual(16.5);
  });

  it('arco arriba: las letras quedan a la misma distancia del centro', () => {
    const t = text({ arcCm: 30 });
    const arc = textArc(t)!;
    const [cx, cy] = textArcCenter(t, textWidth(t), arc);
    const ds = textToPaths(t).flat().map(([x, y]) => Math.hypot(x - cx, y - cy));
    // Entre la base (r - mitad) y la parte de arriba (r + mitad), con un poco de tolerancia.
    expect(Math.min(...ds)).toBeGreaterThan(30 - 3 - 1);
    expect(Math.max(...ds)).toBeLessThan(30 + 3 + 1);
    // Los extremos bajan respecto al medio (curva como un arco arriba).
    const pts = textToPaths(t).flat();
    const left = pts.reduce((a, p) => (p[0] < a[0] ? p : a));
    expect(left[1]).toBeGreaterThan(t.y + 3);
  });

  it('arco abajo: los extremos suben', () => {
    const t = text({ content: 'EST 2010', arcCm: -25 });
    const pts = textToPaths(t).flat();
    const left = pts.reduce((a, p) => (p[0] < a[0] ? p : a));
    const mid = Math.min(...pts.filter((p) => Math.abs(p[0] - (t.x + textWidth(t) / 2)) < 1).map((p) => p[1]));
    expect(left[1]).toBeLessThan(mid);
  });

  it('se guarda y al escalar el arco crece con las letras', () => {
    const d: NeonDesign = { ...emptyDesign(), texts: [text({ arcCm: -20 })] };
    expect(parseDesign(JSON.parse(JSON.stringify(d)))!.texts[0].arcCm).toBe(-20);
    const scaled = scaleElement(d, 't', 2, [0, 0]);
    expect(scaled.texts[0].arcCm).toBeCloseTo(-40);
  });
});

describe('marcos', () => {
  const base = (): NeonDesign => ({ ...emptyDesign(), widthCm: 100, heightCm: 80, texts: [text({ x: 30, y: 35, content: 'BAR', sizeCm: 10 })] });

  it('aro alrededor del diseño: pasa por fuera del neón', () => {
    const d = base();
    const [ring] = frameStrokes(d, 'circulo', 'diseno', 'blanco-frio', 3, id);
    const r = findRings({ ...d, strokes: [ring] });
    expect(r).toHaveLength(1);
    const pts = textToPaths(d.texts[0]).flat();
    for (const [x, y] of pts) expect(Math.hypot(x - r[0].cx, y - r[0].cy)).toBeLessThan(r[0].r - 2.9);
  });

  it('doble aro: dos aros con 2,5 cm entre ellos', () => {
    const rings = findRings({ ...base(), strokes: frameStrokes(base(), 'doble', 'cartel', 'verde', 2, id) });
    expect(rings).toHaveLength(2);
    expect(rings[0].r - rings[1].r).toBeCloseTo(2.5, 1);
    expect(rings[0].r).toBeLessThanOrEqual(40);
  });

  it('rectángulo y óvalo al borde del cartel quedan adentro', () => {
    for (const shape of ['redondeado', 'ovalo'] as const) {
      const [s] = frameStrokes(base(), shape, 'cartel', 'rojo', 2, id);
      for (const [x, y] of s.points) {
        expect(x).toBeGreaterThan(0);
        expect(x).toBeLessThan(100);
        expect(y).toBeGreaterThan(0);
        expect(y).toBeLessThan(80);
      }
      expect(Math.hypot(s.points[0][0] - s.points.at(-1)![0], s.points[0][1] - s.points.at(-1)![1])).toBeLessThan(0.01);
    }
  });

  it('si el marco se sale, el cartel crece y todo queda centrado', () => {
    const d: NeonDesign = { ...emptyDesign(), widthCm: 60, heightCm: 40, texts: [text({ x: 5, y: 15, content: 'CASA BAR', sizeCm: 8 })] };
    const out = addFrame(d, frameStrokes(d, 'circulo', 'diseno', 'blanco-frio', 3, id));
    expect(out.heightCm).toBeGreaterThan(40);
    const ring = findRings(out)[0];
    expect(ring.cx).toBeCloseTo(out.widthCm / 2, 0);
    expect(ring.cy).toBeCloseTo(out.heightCm / 2, 0);
  });

  it('el texto se ajusta al aro por dentro, arriba y abajo', () => {
    const ring = { cx: 50, cy: 50, r: 40, id: 'a' };
    for (const side of ['arriba', 'abajo'] as const) {
      const t = fitTextToRing(text(), ring, side);
      const ds = textToPaths(t).flat().map(([x, y]) => Math.hypot(x - 50, y - 50));
      expect(Math.max(...ds)).toBeLessThan(40 - 0.8);
      expect(Math.min(...ds)).toBeGreaterThan(40 - 2 - t.sizeCm * 2);
      const ys = textToPaths(t).flat().map((p) => p[1]);
      if (side === 'arriba') expect(Math.max(...ys)).toBeLessThan(50);
      else expect(Math.min(...ys)).toBeGreaterThan(50);
    }
  });
});

import { maskArea, outerOutline, regionMask, touchesBorder } from '../../utils/neon/trace';

describe('calcar una zona de la foto', () => {
  // Fondo naranja con un círculo rojo (un pepperoni) y un cuadrado verde.
  const W = 120;
  const H = 80;
  const img = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      let c = [235, 120, 40];
      if (Math.hypot(x - 30, y - 40) < 15) c = [190 + ((x + y) % 7), 30, 30];
      if (x > 70 && x < 100 && y > 25 && y < 55) c = [40, 160, 60];
      img.set([...c, 255], i);
    }

  it('toma solo la zona del color tocado', () => {
    const red = regionMask(img, W, H, 30, 40, 38);
    expect(maskArea(red)).toBeGreaterThan(Math.PI * 14 * 14 * 0.9);
    expect(maskArea(red)).toBeLessThan(Math.PI * 15 * 15 * 1.05);
    const green = regionMask(img, W, H, 85, 40, 38);
    expect(maskArea(green)).toBe(29 * 29);
  });

  it('el borde de la zona es un aro alrededor del pepperoni', () => {
    const outline = outerOutline(regionMask(img, W, H, 30, 40, 38), 0)!;
    for (const [x, y] of outline) expect(Math.abs(Math.hypot(x - 30, y - 40) - 15)).toBeLessThan(2);
  });

  it('el fondo llega al borde de la foto; los detalles no', () => {
    expect(touchesBorder(regionMask(img, W, H, 5, 5, 38))).toBe(true);
    expect(touchesBorder(regionMask(img, W, H, 30, 40, 38))).toBe(false);
  });

  it('lo transparente no se calca', () => {
    const clear = new Uint8ClampedArray(W * H * 4);
    expect(maskArea(regionMask(clear, W, H, 10, 10, 38))).toBe(0);
  });
});

import { maskThickness } from '../../utils/neon/image';
import { thin, traceSkeleton } from '../../utils/neon/trace';

describe('partes delgadas', () => {
  it('mide el grosor de una raya y su línea central es un solo tramo', () => {
    const W = 100;
    const H = 40;
    const data = new Uint8Array(W * H);
    // Raya diagonal de unos 6 px de grosor.
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (Math.abs(y - 5 - (x - 10) * 0.3) < 3 && x > 10 && x < 90) data[y * W + x] = 1;
    const mask = { width: W, height: H, data };
    expect(maskThickness(mask)).toBeGreaterThan(4);
    expect(maskThickness(mask)).toBeLessThan(8);
    const long = traceSkeleton(thin(mask)).filter((p) => p.length > 20);
    expect(long).toHaveLength(1);
  });
});

describe('calcar distingue el tono, no solo la luz', () => {
  it('una letra magenta oscura no se junta con el tablero gris del mismo brillo', () => {
    const W = 80;
    const H = 40;
    const img = new Uint8ClampedArray(W * H * 4);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) img.set(x > 20 && x < 40 && y > 10 && y < 30 ? [80, 34, 62, 255] : [83, 85, 84, 255], (y * W + x) * 4);
    expect(maskArea(regionMask(img, W, H, 30, 20, 22))).toBe(19 * 19);
    expect(maskArea(regionMask(img, W, H, 30, 20, 38))).toBe(19 * 19);
  });
});

import { innerHoles, shrinkMask } from '../../utils/neon/trace';

describe('huecos de las letras', () => {
  // Un anillo (como una o): 40x40 con un hueco de 16x16 en el centro.
  const ring = () => {
    const w = 60;
    const data = new Uint8Array(w * w);
    for (let y = 10; y < 50; y++) for (let x = 10; x < 50; x++) data[y * w + x] = x >= 22 && x < 38 && y >= 22 && y < 38 ? 0 : 1;
    return { width: w, height: w, data };
  };

  it('encuentra el ojo de la letra y no el fondo de afuera', () => {
    const holes = innerHoles(ring(), 20);
    expect(holes).toHaveLength(1);
    expect(maskArea(holes[0])).toBe(16 * 16);
  });

  it('ignora los huecos chicos (poros) y da el contorno del hueco', () => {
    expect(innerHoles(ring(), 300)).toHaveLength(0);
    const loop = outerOutline(innerHoles(ring(), 20)[0], 0)!;
    const xs = loop.map((p) => p[0]);
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(21);
    expect(Math.max(...xs)).toBeLessThanOrEqual(39);
  });

  it('encoger deja el hueco más chico para el tubo', () => {
    const hole = innerHoles(ring(), 20)[0];
    expect(maskArea(shrinkMask(hole, 2))).toBeLessThan(maskArea(hole));
    expect(shrinkMask(hole, 0)).toBe(hole);
  });
});

import { borderSides, looksLikeBackground } from '../../utils/neon/trace';

describe('fondo o dibujo cortado por la foto', () => {
  const block = (x0: number, y0: number, x1: number, y1: number) => {
    const w = 100;
    const data = new Uint8Array(w * w);
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) data[y * w + x] = 1;
    return { width: w, height: w, data };
  };

  it('un ícono que la foto corta por abajo se calca', () => {
    const icon = block(30, 60, 50, 100);
    expect(borderSides(icon)).toBe(1);
    expect(looksLikeBackground(icon)).toBe(false);
  });

  it('lo que toca dos lados o llena un lado es fondo', () => {
    expect(looksLikeBackground(block(0, 50, 100, 100))).toBe(true);
    expect(looksLikeBackground(block(0, 0, 30, 30))).toBe(true);
    expect(looksLikeBackground(block(20, 0, 80, 40))).toBe(true);
  });
});

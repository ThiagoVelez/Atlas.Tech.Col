/**
 * La placa del cartel y la medida total. Reutiliza el acrílico a la medida de Neón Studio 3D:
 * 'ajustado' (rectángulo justo con margen) y 'silueta' (el contorno de las letras crecido el margen,
 * calculado con el mismo mapa de distancias y marching squares del calcado de fotos).
 */
import { simplify } from '../neon/geometry';
import { distanceToInk, traceContours, type Mask } from '../neon/trace';
import { LIGHTBOX_DEPTH_CM, canBeDoubleSided, materialLabel, plateShapeLabel } from './catalog';
import { pointInPoly, polysArea, polysBox, signedArea, textOutline, type GlyphFont } from './glyphs';
import type { AcrylicSign, FontId, Plate, Point, SignText } from './types';

export type Fonts = ReadonlyMap<FontId, GlyphFont>;
export type Box = { minX: number; minY: number; maxX: number; maxY: number };

/** Contornos del texto ya puestos en su lugar del cartel. */
export const placedText = (t: SignText, fonts: Fonts): Point[][] => {
  const font = fonts.get(t.font);
  if (!font) return [];
  return textOutline(font, t.font, t.text, t.heightCm).polys.map((p) => p.map(([x, y]) => [x + t.x, y + t.y] as Point));
};

const logoPoly = (sign: AcrylicSign): Point[] | null => {
  const l = sign.logo;
  if (!l) return null;
  const w = l.widthCm / 2;
  const h = (l.widthCm * l.aspect) / 2;
  return [
    [l.x - w, l.y - h],
    [l.x + w, l.y - h],
    [l.x + w, l.y + h],
    [l.x - w, l.y + h],
  ];
};

/**
 * Todo lo que va sobre el cartel (letras y logo), en cm. Con doble cara, también lo de atrás, que
 * es lo mismo visto desde el otro lado (espejado): el acrílico a la medida debe cubrir las dos caras.
 */
export const contentPolys = (sign: AcrylicSign, fonts: Fonts): Point[][] => {
  const polys = sign.texts.flatMap((t) => placedText(t, fonts));
  const logo = logoPoly(sign);
  const front = logo ? [...polys, logo] : polys;
  if (!(sign.doubleSided && canBeDoubleSided(sign.mounting))) return front;
  return [...front, ...front.map((p) => p.map(([x, y]) => [-x, y] as Point))];
};

const ellipse = (rx: number, ry: number, n = 120): Point[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return [Math.cos(a) * rx, Math.sin(a) * ry] as Point;
  });

export const roundedRect = (cx: number, cy: number, w: number, h: number, r: number): Point[] => {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  if (rr < 0.01) return [[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2]];
  const out: Point[] = [];
  const corners: [number, number, number][] = [
    [cx + w / 2 - rr, cy - h / 2 + rr, -Math.PI / 2],
    [cx + w / 2 - rr, cy + h / 2 - rr, 0],
    [cx - w / 2 + rr, cy + h / 2 - rr, Math.PI / 2],
    [cx - w / 2 + rr, cy - h / 2 + rr, Math.PI],
  ];
  for (const [x, y, start] of corners)
    for (let i = 0; i <= 8; i++) {
      const a = start + (i / 8) * (Math.PI / 2);
      out.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]);
    }
  return out;
};

/** Rellena los contornos (regla par-impar) en una máscara de `ppc` píxeles por cm. */
export const rasterize = (polys: readonly Point[][], box: Box, ppc: number, pad: number): Mask => {
  const width = Math.max(1, Math.ceil((box.maxX - box.minX) * ppc) + pad * 2);
  const height = Math.max(1, Math.ceil((box.maxY - box.minY) * ppc) + pad * 2);
  const data = new Uint8Array(width * height);
  const edges: [number, number, number, number][] = [];
  for (const p of polys)
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const ax = (p[j][0] - box.minX) * ppc + pad;
      const ay = (p[j][1] - box.minY) * ppc + pad;
      const bx = (p[i][0] - box.minX) * ppc + pad;
      const by = (p[i][1] - box.minY) * ppc + pad;
      if (ay !== by) edges.push([ax, ay, bx, by]);
    }
  const xs: number[] = [];
  for (let y = 0; y < height; y++) {
    const cy = y + 0.5;
    xs.length = 0;
    for (const [ax, ay, bx, by] of edges) if (ay > cy !== by > cy) xs.push(ax + ((cy - ay) * (bx - ax)) / (by - ay));
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const x0 = Math.max(0, Math.ceil(xs[k] - 0.5));
      const x1 = Math.min(width - 1, Math.floor(xs[k + 1] - 0.5));
      for (let x = x0; x <= x1; x++) data[y * width + x] = 1;
    }
  }
  return { width, height, data };
};

/**
 * Silueta a la medida: el contorno de lo que va en el cartel crecido `marginCm`, con los entrantes
 * redondeados (como los deja la fresadora). Puede salir más de una pieza si las palabras quedan lejos.
 */
export const silhouetteOutlines = (polys: readonly Point[][], marginCm: number): Point[][] => {
  const box = polysBox(polys);
  if (!box) return [];
  const span = Math.max(box.maxX - box.minX, box.maxY - box.minY) + marginCm * 4;
  const ppc = Math.min(6, 700 / Math.max(1, span));
  const round = marginCm * 0.8 * ppc;
  const reach = marginCm * ppc + round;
  const pad = Math.ceil(reach) + 2;
  const base = rasterize(polys, box, ppc, pad);
  const n = base.width * base.height;
  const dist = distanceToInk(base);
  const grown = new Uint8Array(n);
  for (let i = 0; i < n; i++) grown[i] = dist[i] <= reach ? 1 : 0;
  // Cierre: se crece de más y se encoge lo mismo; luego se devuelve el margen pedido.
  const outside = distanceToInk({ width: base.width, height: base.height, data: grown.map((v) => (v ? 0 : 1)) });
  const data = new Uint8Array(n);
  for (let i = 0; i < n; i++) data[i] = (grown[i] && outside[i] > round) || dist[i] <= marginCm * ppc ? 1 : 0;
  const contours = traceContours({ width: base.width, height: base.height, data });
  const toCm = (p: Point[]) => simplify(p, 0.5).map(([x, y]) => [(x - pad) / ppc + box.minX, (y - pad) / ppc + box.minY] as Point);
  const cm = contours.map(toCm).filter((p) => p.length > 2);
  // Solo los de afuera (los huecos interiores de la placa no se cortan).
  return cm.filter((p, i) => !cm.some((q, j) => j !== i && Math.abs(signedArea(q)) > Math.abs(signedArea(p)) && pointInPoly(p[0], q)));
};

/** Contornos de la placa en cm (vacío si son letras sueltas). */
export const plateOutlines = (sign: AcrylicSign, fonts: Fonts): Point[][] => {
  const p = sign.plate;
  switch (p.shape) {
    case 'ninguna':
      return [];
    case 'circulo':
      return [ellipse(p.widthCm / 2, p.widthCm / 2)];
    case 'ovalo':
      return [ellipse(p.widthCm / 2, p.heightCm / 2)];
    case 'rectangulo':
      return [roundedRect(0, 0, p.widthCm, p.heightCm, 0)];
    case 'redondeado':
      return [roundedRect(0, 0, p.widthCm, p.heightCm, Math.min(p.widthCm, p.heightCm) * 0.14)];
    case 'ajustado': {
      const b = polysBox(contentPolys(sign, fonts));
      if (!b) return [roundedRect(0, 0, p.widthCm, p.heightCm, 1)];
      const m = p.marginCm;
      return [roundedRect((b.minX + b.maxX) / 2, (b.minY + b.maxY) / 2, b.maxX - b.minX + m * 2, b.maxY - b.minY + m * 2, Math.min(2, m))];
    }
    case 'silueta': {
      const out = silhouetteOutlines(contentPolys(sign, fonts), p.marginCm);
      return out.length ? out : [roundedRect(0, 0, p.widthCm, p.heightCm, 1)];
    }
  }
};

/** Recuadro de todo el cartel (placa y contenido). */
export const signBox = (sign: AcrylicSign, fonts: Fonts, plate = plateOutlines(sign, fonts)): Box => {
  const b = polysBox([...plate, ...contentPolys(sign, fonts)]);
  return b ?? { minX: -sign.plate.widthCm / 2, minY: -sign.plate.heightCm / 2, maxX: sign.plate.widthCm / 2, maxY: sign.plate.heightCm / 2 };
};

export const boxSize = (b: Box) => ({ w: b.maxX - b.minX, h: b.maxY - b.minY });

/** Grosor de la placa en cm (la caja de luz tiene fondo). */
export const plateDepthCm = (sign: AcrylicSign) =>
  sign.lighting === 'caja' ? LIGHTBOX_DEPTH_CM : sign.plate.rim !== 'ninguno' ? Math.max(3, sign.plate.thicknessMm / 10) : sign.plate.thicknessMm / 10;

/** Texto para el PDF con la forma y el acabado de la placa. */
export const plateLabel = (plate: Plate) =>
  plate.shape === 'ninguna'
    ? 'Sin placa (letras sueltas)'
    : `${plateShapeLabel(plate.shape)}, ${materialLabel(plate.material, plate.color).toLowerCase()}, ${plate.thicknessMm} mm${plate.shape === 'ajustado' || plate.shape === 'silueta' ? `, ${plate.marginCm} cm de margen` : ''}`;

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Medidas para cotizar: área de la placa y de las letras en m², en una cara. */
export const quoteAreas = (sign: AcrylicSign, fonts: Fonts) => {
  const plate = plateOutlines(sign, fonts);
  const plateM2 = plate.reduce((s, p) => s + Math.abs(signedArea(p)), 0) / 10000;
  const lettersM2 = sign.texts.reduce((s, t) => s + polysArea(placedText(t, fonts)), 0) / 10000;
  return { plateM2: round2(plateM2), lettersM2: round2(lettersM2) };
};

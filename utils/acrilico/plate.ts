/**
 * La placa del cartel y la medida total. Reutiliza el acrílico a la medida de Neón Studio 3D:
 * 'ajustado' (rectángulo justo con margen) y 'silueta' (el contorno de las letras crecido el margen,
 * calculado con el mismo mapa de distancias y marching squares del calcado de fotos).
 */
import { simplify } from '../neon/geometry';
import { distanceToInk, traceContours, type Mask } from '../neon/trace';
import { LIGHTBOX_DEPTH_CM, effectiveLogoMode, hasTwoFaces, materialLabel, plateShapeLabel } from './catalog';
import { pointInPoly, polysArea, polysBox, signedArea, textOutline, type GlyphFont } from './glyphs';
import type { AcrylicSign, FontId, LogoMode, Plate, Point, SignLogo, SignText } from './types';

export type Fonts = ReadonlyMap<FontId, GlyphFont>;
export type Box = { minX: number; minY: number; maxX: number; maxY: number };

/** Giro en grados llevado a -180..180 (0 si no es un número). */
export const normalizeRotation = (deg: unknown): number => {
  if (typeof deg !== 'number' || !Number.isFinite(deg)) return 0;
  const r = ((((Math.round(deg) + 180) % 360) + 360) % 360) - 180;
  return r === -180 ? 180 : r;
};

/**
 * Lleva un punto relativo al centro del elemento a su lugar en el cartel, girado `deg` grados.
 * Con y hacia abajo (como el tablero), un ángulo positivo se ve en sentido horario.
 */
export const placer = (cx: number, cy: number, deg = 0) => {
  const a = (normalizeRotation(deg) * Math.PI) / 180;
  if (!a) return ([x, y]: Point): Point => [cx + x, cy + y];
  const c = Math.cos(a);
  const s = Math.sin(a);
  return ([x, y]: Point): Point => [cx + x * c - y * s, cy + x * s + y * c];
};

/** Contornos del texto ya puestos (y girados) en su lugar del cartel. */
export const placedText = (t: SignText, fonts: Fonts): Point[][] => {
  const font = fonts.get(t.font);
  if (!font) return [];
  const put = placer(t.x, t.y, t.rotation);
  return textOutline(font, t.font, t.text, t.heightCm).polys.map((p) => p.map(put));
};

const scaleLogo = (l: SignLogo, polys: readonly Point[][]): Point[][] => {
  const put = placer(l.x, l.y, l.rotation);
  return polys.map((p) => p.map(([x, y]) => put([x * l.widthCm, y * l.widthCm])));
};

/** Esquinas de la imagen (giradas), en orden: arriba-izq., arriba-der., abajo-der., abajo-izq. */
export const logoRect = (l: SignLogo): Point[] => {
  const w = l.widthCm / 2;
  const h = (l.widthCm * l.aspect) / 2;
  const put = placer(l.x, l.y, l.rotation);
  return ([[-w, -h], [w, -h], [w, h], [-w, h]] as Point[]).map(put);
};

/** Modo real de la imagen en este cartel (sin placa no se puede imprimir encima). */
export const logoMode = (sign: AcrylicSign): LogoMode | null =>
  sign.logo ? effectiveLogoMode(sign.logo.mode, sign.plate.shape, !!sign.logo.shape?.length) : null;

/** Corte de afuera de la imagen en cm: su silueta con margen, o su rectángulo si no tiene forma. */
export const logoOutline = (sign: AcrylicSign): Point[][] => {
  const l = sign.logo;
  if (!l) return [];
  return l.outline?.length ? scaleLogo(l, l.outline) : [logoRect(l)];
};

/** La forma del dibujo en cm, con sus huecos (para el acrílico con su forma). */
export const logoShape = (sign: AcrylicSign): Point[][] => {
  const l = sign.logo;
  if (!l) return [];
  return l.shape?.length ? scaleLogo(l, l.shape) : [logoRect(l)];
};

/** Lo que ocupa la imagen en el cartel: la forma si va en relieve, si no su corte de afuera. */
const logoPolys = (sign: AcrylicSign): Point[][] => (logoMode(sign) === 'relieve' ? logoShape(sign) : logoOutline(sign));

/**
 * Todo lo que va sobre el cartel (letras y logo), en cm. Con doble cara, también lo de atrás, que
 * es lo mismo visto desde el otro lado (espejado): el acrílico a la medida debe cubrir las dos caras.
 */
export const contentPolys = (sign: AcrylicSign, fonts: Fonts): Point[][] => {
  const polys = sign.texts.flatMap((t) => placedText(t, fonts));
  const front = [...polys, ...logoPolys(sign)];
  if (!hasTwoFaces(sign)) return front;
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
 * Contornos de afuera de la máscara crecida `marginPx`, con los entrantes redondeados `roundPx` (como
 * los deja la fresadora). En píxeles de la máscara (sin el relleno de `pad`); puede haber varias piezas.
 */
export const maskOutlines = (base: Mask, marginPx: number, roundPx: number, simplifyPx = 0.5): Point[][] => {
  const n = base.width * base.height;
  const reach = marginPx + roundPx;
  const dist = distanceToInk(base);
  const grown = new Uint8Array(n);
  for (let i = 0; i < n; i++) grown[i] = dist[i] <= reach ? 1 : 0;
  // Cierre: se crece de más y se encoge lo mismo; luego se devuelve el margen pedido.
  const outside = distanceToInk({ width: base.width, height: base.height, data: grown.map((v) => (v ? 0 : 1)) });
  const data = new Uint8Array(n);
  for (let i = 0; i < n; i++) data[i] = (grown[i] && outside[i] > roundPx) || dist[i] <= marginPx ? 1 : 0;
  const all = traceContours({ width: base.width, height: base.height, data })
    .map((p) => simplify(p, simplifyPx))
    .filter((p) => p.length > 2);
  // Solo los de afuera (los huecos interiores no se cortan).
  return all.filter((p, i) => !all.some((q, j) => j !== i && Math.abs(signedArea(q)) > Math.abs(signedArea(p)) && pointInPoly(p[0], q)));
};

/**
 * Silueta a la medida: el contorno de lo que va en el cartel crecido `marginCm`. Puede salir más de una
 * pieza si las palabras quedan lejos.
 */
export const silhouetteOutlines = (polys: readonly Point[][], marginCm: number): Point[][] => {
  const box = polysBox(polys);
  if (!box) return [];
  const span = Math.max(box.maxX - box.minX, box.maxY - box.minY) + marginCm * 4;
  const ppc = Math.min(6, 700 / Math.max(1, span));
  const round = marginCm * 0.8 * ppc;
  const pad = Math.ceil(marginCm * ppc + round) + 2;
  const base = rasterize(polys, box, ppc, pad);
  // Poca simplificación (los escalones del mapa de píxeles se quitan suavizando, no recortando la
  // curva) y luego tres pasadas de Chaikin: el borde queda redondo y parejo, como el de Neón.
  return maskOutlines(base, marginCm * ppc, round, Math.max(0.6, 0.12 * ppc)).map((p) =>
    simplify(smoothClosed(p.map(([x, y]) => [(x - pad) / ppc + box.minX, (y - pad) / ppc + box.minY] as Point), 3), 0.03),
  );
};

/**
 * Suaviza un contorno cerrado cortando sus esquinas (Chaikin): cada pasada cambia cada vértice por dos
 * puntos al 25 % y al 75 % de sus lados. El borde se redondea y se mete apenas unos milímetros.
 */
export const smoothClosed = (poly: readonly Point[], passes = 3): Point[] => {
  let pts = poly as Point[];
  for (let k = 0; k < passes && pts.length >= 3; k++) {
    const next: Point[] = [];
    for (let i = 0; i < pts.length; i++) {
      const [ax, ay] = pts[i];
      const [bx, by] = pts[(i + 1) % pts.length];
      next.push([ax * 0.75 + bx * 0.25, ay * 0.75 + by * 0.25], [ax * 0.25 + bx * 0.75, ay * 0.25 + by * 0.75]);
    }
    pts = next;
  }
  return pts;
};

// ── Caché ───────────────────────────────────────────────────────────────────
// La silueta sale de un mapa de distancias (la parte más pesada del editor). Se guarda por cartel (el
// tablero, la vista 3D y la barra piden el mismo) y por contenido (cambiar un color no la recalcula).

const plateCache = new WeakMap<AcrylicSign, { fonts: Fonts; outlines: Point[][] }>();
const silhouetteCache = new Map<string, Point[][]>();
const arrayIds = new WeakMap<object, number>();
let nextArrayId = 1;
/** Identidad de un arreglo grande (los contornos de la imagen) sin recorrerlo. */
const idOf = (a: object | undefined) => {
  if (!a) return 0;
  let id = arrayIds.get(a);
  if (!id) arrayIds.set(a, (id = nextArrayId++));
  return id;
};

/** Lo que define la silueta: letras, imagen, doble cara y margen (no los colores ni la luz). */
const silhouetteKey = (sign: AcrylicSign) => {
  const l = sign.logo;
  return JSON.stringify([
    sign.plate.marginCm,
    hasTwoFaces(sign),
    sign.texts.map((t) => [t.text, t.font, t.heightCm, t.x, t.y, t.rotation ?? 0]),
    l ? [l.x, l.y, l.widthCm, l.aspect, l.rotation ?? 0, logoMode(sign), idOf(l.outline), idOf(l.shape)] : null,
  ]);
};

const cachedSilhouette = (sign: AcrylicSign, fonts: Fonts): Point[][] => {
  const key = silhouetteKey(sign);
  const hit = silhouetteCache.get(key);
  if (hit) return hit;
  const out = silhouetteOutlines(contentPolys(sign, fonts), sign.plate.marginCm);
  if (silhouetteCache.size > 24) silhouetteCache.delete(silhouetteCache.keys().next().value as string);
  silhouetteCache.set(key, out);
  return out;
};

/** Contornos de la placa en cm (vacío si son letras sueltas). Se calculan una sola vez por cartel. */
export const plateOutlines = (sign: AcrylicSign, fonts: Fonts): Point[][] => {
  const hit = plateCache.get(sign);
  if (hit && hit.fonts === fonts) return hit.outlines;
  const outlines = computePlateOutlines(sign, fonts);
  plateCache.set(sign, { fonts, outlines });
  return outlines;
};

const computePlateOutlines = (sign: AcrylicSign, fonts: Fonts): Point[][] => {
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
      const out = cachedSilhouette(sign, fonts);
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
  const mode = logoMode(sign);
  // La imagen cuenta como pieza aparte cuando se corta (impresa sobre la placa ya está en la placa).
  const logoM2 = mode === 'relieve' ? polysArea(logoShape(sign)) / 10000 : mode === 'cortado' ? polysArea(logoOutline(sign)) / 10000 : 0;
  return { plateM2: round2(plateM2), lettersM2: round2(lettersM2), logoM2: round2(logoM2) };
};

/**
 * Fotos subidas en Neón Studio 3D (solo navegador): se leen del archivo, se reducen y se pasan a
 * JPEG para guardarlas con el diseño, o a píxeles para trazarlas como neón (ver trace.ts).
 */
import { centerLines, distanceToInk, fillSmallHoles, innerHoles, shrinkMask, smoothMask, thin, maskArea, openMask, outerOutline, regionMask, removeBackground, shapeMask, looksLikeBackground, toGray, toMask, traceContours, otsuThreshold, type Mask } from './trace';
import { pathLength, smoothPath } from './geometry';
import { smoothLoop } from './curves';
import { MAX_PHOTO_CHARS } from './storage';
import type { Point } from './types';

export const PHOTO_MAX_SIDE = 1600;

export const loadImageFile = (file: File): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) return reject(new Error('no es imagen'));
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('imagen ilegible'));
    };
    img.src = url;
  });

const drawScaled = (img: HTMLImageElement, maxSide: number, background?: string, maxUpscale = 1) => {
  const k = Math.min(maxUpscale, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.naturalWidth * k));
  canvas.height = Math.max(1, Math.round(img.naturalHeight * k));
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('sin canvas');
  if (background) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return { canvas, ctx };
};

/** Foto reducida a JPEG (data URL), con su proporción alto / ancho. */
export const photoToDataUrl = (img: HTMLImageElement, maxSide = PHOTO_MAX_SIDE, quality = 0.84): { dataUrl: string; aspect: number } => {
  const { canvas } = drawScaled(img, maxSide, '#ffffff');
  return { dataUrl: canvas.toDataURL('image/jpeg', quality), aspect: canvas.height / canvas.width };
};

/** Píxeles RGBA de la imagen reducida a `maxSide` (para trazarla). */
export const imagePixels = (img: HTMLImageElement, maxSide: number, maxUpscale = 1): { data: Uint8ClampedArray; width: number; height: number } => {
  const { canvas, ctx } = drawScaled(img, maxSide, undefined, maxUpscale);
  return { data: ctx.getImageData(0, 0, canvas.width, canvas.height).data, width: canvas.width, height: canvas.height };
};

export const loadImageUrl = (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('imagen ilegible'));
    img.src = src;
  });

/** La foto con el fondo liso (el de las esquinas) transparente, en PNG de hasta `maxSide` px. */
export const photoWithoutBackground = async (src: string, maxSide = 1000): Promise<string> => {
  const img = await loadImageUrl(src);
  const { canvas, ctx } = drawScaled(img, maxSide);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  data.data.set(removeBackground(data.data, canvas.width, canvas.height));
  ctx.putImageData(data, 0, 0);
  return canvas.toDataURL('image/png');
};

/**
 * Camino de neón que rodea el dibujo de la foto (que ocupa todo el cartel de widthCm x heightCm),
 * a `marginCm` de su borde. En centímetros del tablero; null si no se encontró dibujo.
 */
/** Medio ancho del tubo de neón flex (1 cm de ancho). */
const TUBE_HALF_CM = 0.5;

/**
 * Separación entre el borde del dibujo y el neón que lo rodea. "borde": el centro del tubo va justo sobre
 * el borde; "pegado": el tubo toca el borde por fuera; un número: esos centímetros de aire entre ambos.
 */
export type OutlineGap = 'borde' | 'pegado' | number;

/** Distancia del borde del dibujo al centro del tubo para cada separación. */
export const outlineOffsetCm = (gap: OutlineGap): number =>
  gap === 'borde' ? 0 : gap === 'pegado' ? TUBE_HALF_CM : Math.max(0, gap) + TUBE_HALF_CM;

/**
 * Cómo dobla el contorno en las esquinas del dibujo. "rectas": entra en cada ángulo (almenas, escalones)
 * con una curva mínima, como el neón flex doblado a mano; "amplias": pasa por encima de los entrantes con
 * curvas de unos 3 cm.
 */
export type OutlineCorners = 'rectas' | 'amplias';

const CORNER_SMOOTH_CM: Record<OutlineCorners, number> = { rectas: 0.45, amplias: 1.2 };
const CORNER_BEND_CM: Record<OutlineCorners, number> = { rectas: 0.3, amplias: 3 };

export const outlineAroundPhoto = async (
  src: string,
  widthCm: number,
  gap: OutlineGap,
  corners: OutlineCorners = 'rectas',
): Promise<Point[] | null> => {
  const img = await loadImageUrl(src);
  // Más detalle con esquinas rectas: cada píxel es menos de 1 mm en un cartel de 50 cm.
  const { data, width } = imagePixels(img, corners === 'rectas' ? 700 : 400);
  const height = data.length / 4 / width;
  const k = widthCm / width;
  const bend = Math.min(CORNER_BEND_CM[corners], widthCm * 0.06);
  // Sin las rayitas o restos del fondo de menos de medio centímetro pegados al borde.
  const shape = openMask(shapeMask(data, width, height), 0.25 / k);
  const outline = outerOutline(shape, outlineOffsetCm(gap) / k, bend / k);
  if (!outline) return null;
  return smoothLoop(
    outline.map(([x, y]) => [x * k, y * k] as Point),
    Math.min(CORNER_SMOOTH_CM[corners], widthCm * 0.03),
  );
};

/**
 * Si la tinta tiene dos tonos bien distintos (líneas negras y rellenos de color), solo la parte más
 * oscura: las líneas del dibujo. Null si la tinta es de un solo tono.
 */
const darkestLayer = (gray: Uint8Array, ink: Mask): Mask | null => {
  const values: number[] = [];
  for (let i = 0; i < gray.length; i++) if (ink.data[i]) values.push(gray[i]);
  if (values.length < 50) return null;
  const t = otsuThreshold(Uint8Array.from(values));
  let [darkSum, dark, lightSum] = [0, 0, 0];
  for (const v of values) {
    if (v <= t) {
      darkSum += v;
      dark++;
    } else lightSum += v;
  }
  const light = values.length - dark;
  if (!dark || !light) return null;
  // Que la parte oscura sea un tono propio (no solo el borde suavizado de una mancha) y no casi todo.
  if (lightSum / light - darkSum / dark < 60 || dark < values.length * 0.12 || dark > values.length * 0.88) return null;
  return { width: ink.width, height: ink.height, data: ink.data.map((v, i) => (v && gray[i] <= t ? 1 : 0)) };
};

/** Recuadro de un camino. */
const pathBox = (p: Point[]) => {
  const xs = p.map((q) => q[0]);
  const ys = p.map((q) => q[1]);
  return { w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
};

/** Cada mancha de dibujo (píxeles conectados) en su propia máscara, de mayor a menor; sin las de menos de `minArea`. */
const inkParts = (mask: Mask, minArea: number): Mask[] => {
  const { width: w, height: h, data } = mask;
  const seen = new Uint8Array(w * h);
  const parts: { area: number; mask: Mask }[] = [];
  for (let start = 0; start < w * h; start++) {
    if (!data[start] || seen[start]) continue;
    const part = new Uint8Array(w * h);
    const stack = [start];
    seen[start] = 1;
    let area = 0;
    while (stack.length) {
      const i = stack.pop()!;
      part[i] = 1;
      area++;
      const x = i % w;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
        if (j >= 0 && j < w * h && data[j] && !seen[j]) {
          seen[j] = 1;
          stack.push(j);
        }
      }
    }
    if (area >= minArea) parts.push({ area, mask: { width: w, height: h, data: part } });
  }
  return parts.sort((a, b) => b.area - a.area).slice(0, 12).map((p) => p.mask);
};

/**
 * Cómo se traza un logo de "Armar cartel":
 * - "silueta": un solo tubo por el borde de afuera del logo (lo más limpio sobre un logo impreso).
 * - "bordes": un tubo por el borde de cada parte del dibujo (la silueta y las figuras de adentro).
 * - "centro": un tubo por el medio de cada trazo (dibujos a mano, letras de un solo trazo).
 */
export type LogoTraceMode = 'silueta' | 'bordes' | 'centro';

/**
 * Traza un logo o dibujo de "Armar cartel" como neón. Devuelve los caminos en píxeles de la imagen
 * reducida (width x height), que es lo que ocupa la foto completa. Antes de trazar, la máscara se
 * alisa y se le quitan motas, rayitas y poros: así los tubos salen lisos y con curvas parejas.
 */
export const traceLogo = (
  img: HTMLImageElement,
  maxSide: number,
  mode: LogoTraceMode,
  invert?: boolean,
): { paths: Point[][]; width: number; height: number } => {
  // Una imagen chica se amplía (con suavizado) para que los bordes no salgan en escalones.
  const { data, width, height } = imagePixels(img, maxSide, 3);
  const size = Math.max(width, height);
  const unit = size / 300;
  // Sin el fondo liso, lo que queda es el logo completo (con sus partes blancas de adentro).
  const whole = openMask(shapeMask(removeBackground(data, width, height), width, height), unit * 1.5);
  const silhouette = outerOutline(fillSmallHoles(whole, size * size), unit * 0.6, unit * 3);
  const outside = silhouette ? smoothLoop(silhouette, unit * 2.5) : null;
  if (mode === 'silueta') return { paths: outside ? [outside] : [], width, height };
  const gray = toGray(data, width, height);
  const raw = toMask(gray, width, height, { invert });
  let paths: Point[][];
  if (mode === 'centro') {
    // Logo con líneas oscuras y rellenos de color (un zorro naranja con contorno negro): el neón va
    // sobre las líneas, no por el medio de las manchas de color.
    const lines = invert ? raw : (darkestLayer(gray, raw) ?? raw);
    const clean = smoothMask(fillSmallHoles(openMask(lines, unit * 0.6), (unit * 2) ** 2), Math.max(1, unit));
    paths = [];
    // Parte por parte: lo delgado lleva un tubo por el centro; lo grueso (una mancha, el relleno de un
    // escudo) no tiene "centro" que seguir, así que el tubo va por su borde, como al calcar.
    const around = (m: Mask) => {
      const o = outerOutline(fillSmallHoles(m, size * size), 0, unit * 2);
      if (o) paths.push(smoothLoop(o, unit * 1.6));
    };
    for (const part of inkParts(clean, size * size * 0.0006)) {
      const thick = Math.max(1, maskThickness(part));
      // Gruesa (el relleno de un escudo) o compacta, con poco largo para su grosor (la oreja del zorro, el
      // triángulo de un escudo partido): no tiene una línea que seguir por el centro, va por su borde. Las
      // líneas de verdad son mucho más largas que gruesas (más de 25 veces). Una mota compacta diminuta
      // (un pedacito entre letras) no lleva tubo.
      const area = maskArea(part);
      if (thick >= size * 0.045 || area / (thick * thick) < 15) {
        if (area >= size * size * 0.001) around(part);
        continue;
      }
      // Dentro de una parte de líneas puede haber una mancha pegada mucho más gruesa que la línea: esa va
      // por su borde y el resto de la parte, por el centro de cada línea.
      const blobs = openMask(part, Math.max(unit * 2, thick * 0.9));
      const blobParts = inkParts(blobs, thick * thick * 3);
      const thin: Mask = blobParts.length ? { ...part, data: part.data.map((v, i) => (v && !blobs.data[i] ? 1 : 0)) } : part;
      paths.push(...centerLines(thin, Math.max(2, thick)).map((p) => smoothPath(p, unit * 1.5, unit)));
      blobParts.forEach(around);
    }
  } else {
    // Sin las rayitas más finas que ~1 % del logo (las líneas blancas de un escudo, el borde dentado de un JPEG).
    const shape = smoothMask(fillSmallHoles(openMask(raw, unit * 1.2), (unit * 3) ** 2), Math.max(1, unit * 1.5));
    // Como lo haría un rotulista: la silueta y el contorno de afuera de cada parte grande, sin meterse
    // en los huecos de las letras ni en los detalles chicos (ahí el tubo se enreda).
    const parts = inkParts(shape, size * size * 0.012)
      .map((part) => outerOutline(fillSmallHoles(part, size * size), 0, unit * 2))
      .filter((o): o is Point[] => !!o)
      .map((o) => smoothLoop(o, unit * 1.6));
    const box = outside ? pathBox(outside) : null;
    // La parte que es casi toda la silueta (el borde del escudo) no se repite.
    const same = (p: Point[]) => {
      if (!box) return false;
      const b = pathBox(p);
      return Math.abs(b.w - box.w) + Math.abs(b.h - box.h) < unit * 12;
    };
    paths = [...(outside ? [outside] : []), ...parts.filter((p) => !same(p))].slice(0, 12);
  }
  const minLen = size * (mode === 'centro' ? 0.04 : 0.08);
  return {
    paths: paths
      .filter((p) => p.length >= 2 && pathLength(p) >= minLen)
      .sort((a, b) => pathLength(b) - pathLength(a))
      .slice(0, 40),
    width,
    height,
  };
};

/**
 * Modo inicial para una foto: un logo relleno (un escudo, una mancha de color) va por la silueta;
 * un dibujo de líneas delgadas, por el centro de cada línea.
 */
export const suggestedLogoMode = (img: HTMLImageElement): LogoTraceMode => {
  try {
    const { data, width, height } = imagePixels(img, 200);
    const mask = toMask(toGray(data, width, height), width, height);
    // Recuadro que ocupa el dibujo.
    let [minX, minY, maxX, maxY, ink] = [width, height, -1, -1, 0];
    for (let i = 0; i < mask.data.length; i++) {
      if (!mask.data[i]) continue;
      const x = i % width;
      const y = (i - x) / width;
      ink++;
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
    if (!ink) return 'silueta';
    // Un logo relleno tiene tinta en buena parte de su recuadro; un dibujo a mano son líneas sueltas.
    return ink / ((maxX - minX + 1) * (maxY - minY + 1)) > 0.25 ? 'silueta' : 'centro';
  } catch {
    return 'silueta';
  }
};

/** Rectángulo (en cm del tablero) donde quedó la foto completa de un logo de "Armar cartel". */
export type PrintPlacement = { img: HTMLImageElement; x: number; y: number; w: number; h: number };

/**
 * Imagen que se imprime en el acrílico debajo del neón: cada logo sin su fondo liso, en el mismo lugar
 * donde quedó su neón, sobre un lienzo transparente del tamaño del cartel. Si ya había foto del
 * acrílico, los logos van encima de ella. Devuelve un data URL que cabe en el diseño guardado.
 */
export const composePrint = async (
  widthCm: number,
  heightCm: number,
  placements: PrintPlacement[],
  under?: string,
): Promise<string | null> => {
  if (!placements.length) return null;
  for (const maxSide of [1600, 1200, 900]) {
    const k = maxSide / Math.max(widthCm, heightCm);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(widthCm * k));
    canvas.height = Math.max(1, Math.round(heightCm * k));
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.imageSmoothingQuality = 'high';
    if (under) ctx.drawImage(await loadImageUrl(under), 0, 0, canvas.width, canvas.height);
    for (const p of placements) {
      const w = Math.max(1, Math.round(p.w * k));
      const h = Math.max(1, Math.round(p.h * k));
      const { canvas: logo, ctx: lctx } = drawScaled(p.img, Math.max(w, h), undefined, 4);
      const px = lctx.getImageData(0, 0, logo.width, logo.height);
      px.data.set(removeBackground(px.data, logo.width, logo.height));
      lctx.putImageData(px, 0, 0);
      ctx.drawImage(logo, Math.round(p.x * k), Math.round(p.y * k), w, h);
    }
    // Con foto del acrílico debajo todo es opaco: JPEG pesa mucho menos. Sin ella, PNG para conservar lo transparente.
    const url = under && !under.startsWith('data:image/png') ? canvas.toDataURL('image/jpeg', 0.86) : canvas.toDataURL('image/png');
    if (url.length <= MAX_PHOTO_CHARS) return url;
  }
  return null;
};

/** Qué tan parecido tiene que ser el color para entrar en la zona calcada. */
export type TraceSensitivity = 'justo' | 'normal' | 'amplio';
export const TRACE_TOLERANCE: Record<TraceSensitivity, number> = { justo: 22, normal: 38, amplio: 60 };

/**
 * Dónde va el tubo al calcar: 'auto' = por el centro en las partes delgadas y sobre el borde en las
 * gruesas; 'borde' = siempre sobre el borde; 'fuera' = rodeando la zona por fuera.
 */
export type TraceMode = 'auto' | 'borde' | 'fuera';

/** Resultado de calcar: los tubos (uno o varios) y si van por el centro de una parte delgada o por su borde. */
/**
 * Lo calcado: los caminos del tubo y `detailCm`, cuánto se puede simplificar al pasarlos a curvas
 * (vector) sin perder el detalle (más fino el dibujo, más chico).
 */
export type RegionTrace = { paths: Point[][]; centro: boolean; detailCm: number } | { error: 'transparente' | 'muy-chica' | 'muy-grande' };

/**
 * Más angosta que esto (cm), una zona se calca con un solo tubo por el centro (una raya, el trazo de una
 * letra): dos tubos de 1 cm por los bordes quedarían pegados y se verían raros.
 */
export const THIN_ZONE_CM = 2.2;

/**
 * Grosor típico de la zona (en píxeles): el doble de la distancia al borde a lo largo de su línea central
 * (percentil 70, para que las uniones, como la de la barra y el palo de la T, no cuenten como gruesas).
 */
export const maskThickness = (mask: Mask): number => {
  const outside: Mask = { width: mask.width, height: mask.height, data: mask.data.map((v) => (v ? 0 : 1)) };
  const d = distanceToInk(outside);
  const skel = thin(mask);
  const along: number[] = [];
  let max = 0;
  for (let i = 0; i < d.length; i++) {
    if (!mask.data[i]) continue;
    if (d[i] > max) max = d[i];
    if (skel.data[i]) along.push(d[i]);
  }
  if (along.length < 5) return max * 2;
  along.sort((a, b) => a - b);
  return along[Math.floor(along.length * 0.7)] * 2;
};

/**
 * Calca con neón una zona de la foto del acrílico (que ocupa todo el cartel de widthCm x heightCm):
 * se toca un punto (en cm del tablero) y el tubo sigue el borde de la zona de ese color, como el neón
 * que recorre el pepperoni o el champiñón de una pizza impresa. `gap` como en outlineAroundPhoto
 * ('borde' = el tubo encima del borde).
 */
/** Tolerancia para pasar lo calcado a curvas: un 12 % del grosor del detalle, entre 0,8 mm y 4 mm. */
export const vectorDetailCm = (thickCm: number) => Math.min(0.4, Math.max(0.08, thickCm * 0.12));

export const traceRegionAt = async (
  src: string,
  widthCm: number,
  heightCm: number,
  at: Point,
  sensitivity: TraceSensitivity = 'normal',
  mode: TraceMode = 'auto',
): Promise<RegionTrace> => {
  const gap: OutlineGap = mode === 'fuera' ? 'pegado' : 'borde';
  const img = await loadImageUrl(src);
  // Un píxel por cada 1,5 mm del cartel (entre 700 y 2000 px): las líneas finas de un logo no se pierden.
  // Una foto chica se amplía (hasta 3 veces, con suavizado): los bordes de las letras salen lisos, sin escalones.
  const { data, width } = imagePixels(img, Math.round(Math.min(2000, Math.max(700, Math.max(widthCm, heightCm) / 0.15))), 3);
  const height = data.length / 4 / width;
  // La foto se estira a todo el cartel, así que cada eje tiene su escala.
  const kx = widthCm / width;
  const ky = heightCm / height;
  const k = (kx + ky) / 2;
  const region = regionMask(data, width, height, at[0] / kx, at[1] / ky, TRACE_TOLERANCE[sensitivity]);
  if (!maskArea(region)) return { error: 'transparente' };
  // Sin las motas y los hilos de menos de 1,5 mm que se cuelan por los bordes (las líneas finas del dibujo se quedan).
  const shape = openMask(region, Math.max(0.75, 0.075 / k));
  const area = maskArea(shape);
  if (area * kx * ky < 0.8) return { error: 'muy-chica' };
  // Lo que se extiende por los bordes de la foto es el fondo (la tela, la pared), no un detalle del dibujo.
  if (area > width * height * 0.6 || looksLikeBackground(region)) return { error: 'muy-grande' };
  // Sin la textura (poros de un bordado, bordes dentados): el grosor y el trazo salen de la forma limpia.
  const clean = smoothMask(fillSmallHoles(shape, (0.6 / k) ** 2), Math.max(1, 0.08 / k));
  // Parte delgada (una raya, el trazo de una letra): un tubo por el centro, como se hacen las letras de neón.
  const thickCm = maskThickness(clean) * k;
  if (mode === 'auto' && thickCm < THIN_ZONE_CM) {
    const paths = centerLines(clean, thickCm / k)
      // Cuanto más fina la línea, menos se simplifica: el tubo sigue cada detalle del trazo.
      .map((p) => smoothPath(p.map(([x, y]) => [x * kx, y * ky] as Point), 0.3, Math.min(0.3, Math.max(0.08, thickCm * 0.2))))
      .filter((p) => p.length >= 2 && pathLength(p) >= 0.8);
    if (paths.length) return { paths, centro: true, detailCm: vectorDetailCm(thickCm) };
  }
  const offsetPx = outlineOffsetCm(gap) / k;
  const round = Math.min(0.45, widthCm * 0.02, Math.max(0.15, thickCm * 0.15));
  const toCm = (p: Point[]) => smoothLoop(p.map(([x, y]) => [x * kx, y * ky] as Point), round);
  const outline = outerOutline(shape, offsetPx, Math.max(1, 0.12 / k));
  if (!outline) return { error: 'muy-chica' };
  const points = toCm(outline);
  if (points.length < 4) return { error: 'muy-chica' };
  // Los huecos de adentro (el ojo de la o, la e, la a, la D): sin ellos la letra parece una mancha.
  // "Por fuera" rodea solo el contorno: un recuadro con letras adentro no repite cada letra.
  const holes = (mode === 'fuera' ? [] : innerHoles(clean, (0.7 / k) ** 2))
    .map((hole) => outerOutline(shrinkMask(hole, offsetPx), 0, Math.max(1, 0.08 / k)))
    .filter((h): h is Point[] => !!h)
    .map(toCm)
    .filter((h) => h.length >= 4 && pathLength(h) >= 1.5);
  return { paths: [points, ...holes], centro: false, detailCm: vectorDetailCm(thickCm) };
};

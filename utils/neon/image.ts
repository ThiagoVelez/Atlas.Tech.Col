/**
 * Fotos subidas en Neón Studio 3D (solo navegador): se leen del archivo, se reducen y se pasan a
 * JPEG para guardarlas con el diseño, o a píxeles para trazarlas como neón (ver trace.ts).
 */
import { centerLines, distanceToInk, fillSmallHoles, innerHoles, shrinkMask, smoothMask, thin, maskArea, openMask, outerOutline, regionMask, removeBackground, shapeMask, looksLikeBackground, type Mask } from './trace';
import { pathLength, smoothPath } from './geometry';
import { smoothLoop } from './curves';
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

/** Qué tan parecido tiene que ser el color para entrar en la zona calcada. */
export type TraceSensitivity = 'justo' | 'normal' | 'amplio';
export const TRACE_TOLERANCE: Record<TraceSensitivity, number> = { justo: 22, normal: 38, amplio: 60 };

/**
 * Dónde va el tubo al calcar: 'auto' = por el centro en las partes delgadas y sobre el borde en las
 * gruesas; 'borde' = siempre sobre el borde; 'fuera' = rodeando la zona por fuera.
 */
export type TraceMode = 'auto' | 'borde' | 'fuera';

/** Resultado de calcar: los tubos (uno o varios) y si van por el centro de una parte delgada o por su borde. */
export type RegionTrace = { paths: Point[][]; centro: boolean } | { error: 'transparente' | 'muy-chica' | 'muy-grande' };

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
    if (paths.length) return { paths, centro: true };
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
  return { paths: [points, ...holes], centro: false };
};

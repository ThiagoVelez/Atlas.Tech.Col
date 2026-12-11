/**
 * Fotos subidas en Neón Studio 3D (solo navegador): se leen del archivo, se reducen y se pasan a
 * JPEG para guardarlas con el diseño, o a píxeles para trazarlas como neón (ver trace.ts).
 */
import { outerOutline, removeBackground, shapeMask } from './trace';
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

const drawScaled = (img: HTMLImageElement, maxSide: number, background?: string) => {
  const k = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.naturalWidth * k));
  canvas.height = Math.max(1, Math.round(img.naturalHeight * k));
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('sin canvas');
  if (background) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return { canvas, ctx };
};

/** Foto reducida a JPEG (data URL), con su proporción alto / ancho. */
export const photoToDataUrl = (img: HTMLImageElement, maxSide = PHOTO_MAX_SIDE, quality = 0.84): { dataUrl: string; aspect: number } => {
  const { canvas } = drawScaled(img, maxSide, '#ffffff');
  return { dataUrl: canvas.toDataURL('image/jpeg', quality), aspect: canvas.height / canvas.width };
};

/** Píxeles RGBA de la imagen reducida a `maxSide` (para trazarla). */
export const imagePixels = (img: HTMLImageElement, maxSide: number): { data: Uint8ClampedArray; width: number; height: number } => {
  const { canvas, ctx } = drawScaled(img, maxSide);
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

/** Radio con el que se suavizan las puntas del contorno: el neón flex no dobla en ángulo vivo. */
export const OUTLINE_SMOOTH_CM = 1.2;
/** Radio mínimo de los dobleces hacia adentro (escalones, almenas): el contorno pasa por encima de ellos. */
export const OUTLINE_BEND_CM = 3;

export const outlineAroundPhoto = async (src: string, widthCm: number, gap: OutlineGap): Promise<Point[] | null> => {
  const img = await loadImageUrl(src);
  const { data, width } = imagePixels(img, 400);
  const height = data.length / 4 / width;
  const k = widthCm / width;
  const outline = outerOutline(shapeMask(data, width, height), outlineOffsetCm(gap) / k, Math.min(OUTLINE_BEND_CM, widthCm * 0.06) / k);
  if (!outline) return null;
  return smoothLoop(
    outline.map(([x, y]) => [x * k, y * k] as Point),
    Math.min(OUTLINE_SMOOTH_CM, widthCm * 0.03),
  );
};

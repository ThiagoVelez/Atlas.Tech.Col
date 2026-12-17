/**
 * Imagen del cliente para el cartel (solo navegador): la abre en casi cualquier formato y la prepara
 * para el acrílico (recortada a su dibujo, con su transparencia) junto con las formas para cortarla.
 * - Lo que el navegador ya abre: JPEG, PNG, WEBP, GIF, BMP, SVG, AVIF, ICO.
 * - HEIC/HEIF (fotos de iPhone) y TIFF: con un decodificador que solo se descarga si se usa.
 */
import { MAX_PHOTO_CHARS } from '../neon/storage';
import { borderColor, hasTransparency, traceLogoPixels } from './logoTrace';
import type { SignLogo } from './types';

export const IMAGE_ACCEPT = 'image/*,.jpg,.jpeg,.jfif,.png,.webp,.gif,.bmp,.svg,.avif,.ico,.heic,.heif,.tif,.tiff';
const MAX_FILE_BYTES = 25 * 1024 * 1024;
const WORK_SIDE = 1600;

const ext = (file: File) => file.name.toLowerCase().split('.').pop() ?? '';
const isHeic = (file: File) => /heic|heif/.test(file.type) || ['heic', 'heif'].includes(ext(file));
const isTiff = (file: File) => /tiff/.test(file.type) || ['tif', 'tiff'].includes(ext(file));
const isSvg = (file: File) => file.type === 'image/svg+xml' || ext(file) === 'svg';

const loadUrl = (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('imagen ilegible'));
    img.src = url;
  });

/** Dibuja la imagen en un lienzo de hasta `maxSide` px, conservando la transparencia. */
const toCanvas = (src: CanvasImageSource, w: number, h: number, maxSide = WORK_SIDE): HTMLCanvasElement => {
  const k = Math.min(1, maxSide / Math.max(w, h));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w * k));
  canvas.height = Math.max(1, Math.round(h * k));
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('sin canvas');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, 0, 0, canvas.width, canvas.height);
  return canvas;
};

const fromBlob = async (blob: Blob, svg = false): Promise<HTMLCanvasElement> => {
  const url = URL.createObjectURL(blob);
  try {
    const img = await loadUrl(url);
    // Un SVG sin tamaño propio se dibuja a 1000 px de ancho.
    const w = img.naturalWidth || (svg ? 1000 : 0);
    const h = img.naturalHeight || (svg ? 1000 : 0);
    if (!w || !h) throw new Error('sin tamaño');
    return toCanvas(img, w, h, svg ? 1000 : WORK_SIDE);
  } catch (err) {
    // Algunos formatos los abre createImageBitmap aunque <img> no.
    if (typeof createImageBitmap !== 'function') throw err;
    const bmp = await createImageBitmap(blob);
    return toCanvas(bmp, bmp.width, bmp.height);
  } finally {
    URL.revokeObjectURL(url);
  }
};

const fromTiff = async (file: File): Promise<HTMLCanvasElement> => {
  const UTIF = (await import('utif')).default as unknown as {
    decode: (b: ArrayBuffer) => { width: number; height: number }[];
    decodeImage: (b: ArrayBuffer, ifd: unknown) => void;
    toRGBA8: (ifd: unknown) => Uint8Array;
  };
  const buf = await file.arrayBuffer();
  const ifd = UTIF.decode(buf)[0];
  if (!ifd) throw new Error('tiff vacío');
  UTIF.decodeImage(buf, ifd);
  const rgba = UTIF.toRGBA8(ifd);
  const full = document.createElement('canvas');
  full.width = ifd.width;
  full.height = ifd.height;
  full.getContext('2d')?.putImageData(new ImageData(new Uint8ClampedArray(rgba), ifd.width, ifd.height), 0, 0);
  return toCanvas(full, full.width, full.height);
};

/** Abre el archivo de imagen en un lienzo (máx. 1600 px). Lanza un error con un mensaje para el usuario. */
export const decodeImageFile = async (file: File): Promise<HTMLCanvasElement> => {
  if (file.size > MAX_FILE_BYTES) throw new Error('La imagen pesa más de 25 MB. Usa una más liviana.');
  try {
    if (isHeic(file)) {
      const heic2any = (await import('heic2any')).default;
      const out = await heic2any({ blob: file, toType: 'image/png' });
      return await fromBlob(Array.isArray(out) ? out[0] : out);
    }
    if (isTiff(file)) return await fromTiff(file);
    return await fromBlob(file, isSvg(file));
  } catch {
    throw new Error('No pudimos abrir esa imagen. Prueba con JPEG, PNG, WEBP, SVG o una foto del celular.');
  }
};

/** Lienzo a data URL con transparencia (WEBP si el navegador lo hace, si no PNG), dentro del tope de guardado. */
const toDataUrl = (canvas: HTMLCanvasElement): string => {
  let c = canvas;
  for (let i = 0; i < 4; i++) {
    const webp = c.toDataURL('image/webp', 0.9);
    const url = webp.startsWith('data:image/webp') ? webp : c.toDataURL('image/png');
    if (url.length <= MAX_PHOTO_CHARS * 0.8) return url;
    c = toCanvas(c, c.width, c.height, Math.round(Math.max(c.width, c.height) * 0.7));
  }
  return c.toDataURL('image/jpeg', 0.8);
};

export type PreparedImage = Pick<SignLogo, 'src' | 'aspect' | 'shape' | 'outline'>;

/**
 * Recorta la imagen a su dibujo y calcula las formas para cortarla. Si no se distingue un dibujo (una
 * foto con fondo variado), queda entera y solo se puede imprimir.
 */
export const prepareImage = (canvas: HTMLCanvasElement): PreparedImage => {
  const small = toCanvas(canvas, canvas.width, canvas.height, 500);
  const ctx = small.getContext('2d', { willReadFrequently: true });
  const px = ctx?.getImageData(0, 0, small.width, small.height);
  const traced = px ? traceLogoPixels(px.data, small.width, small.height) : null;
  if (!traced) return { src: toDataUrl(toCanvas(canvas, canvas.width, canvas.height, 1200)), aspect: canvas.height / canvas.width };
  const k = canvas.width / small.width;
  const crop = document.createElement('canvas');
  const cw = traced.crop.w * k;
  const ch = traced.crop.h * k;
  const scale = Math.min(1, 1200 / Math.max(cw, ch));
  crop.width = Math.max(1, Math.round(cw * scale));
  crop.height = Math.max(1, Math.round(ch * scale));
  const cctx = crop.getContext('2d', { willReadFrequently: true });
  cctx?.drawImage(canvas, -traced.crop.x * k * scale, -traced.crop.y * k * scale, canvas.width * scale, canvas.height * scale);
  // Sin transparencia propia (JPEG): se quita el fondo para que solo se imprima el dibujo.
  if (cctx && px && !hasTransparency(px.data, small.width, small.height)) {
    const bg = borderColor(px.data, small.width, small.height);
    const img = cctx.getImageData(0, 0, crop.width, crop.height);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const diff = Math.abs(d[i] - bg[0]) + Math.abs(d[i + 1] - bg[1]) + Math.abs(d[i + 2] - bg[2]);
      d[i + 3] = Math.round(255 * Math.min(1, Math.max(0, (diff - 100) / 70)));
    }
    cctx.putImageData(img, 0, 0);
  }
  return { src: toDataUrl(crop), aspect: traced.aspect, shape: traced.shape, outline: traced.outline };
};

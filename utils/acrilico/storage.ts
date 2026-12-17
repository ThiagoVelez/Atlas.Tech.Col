/** Guarda el último cartel en el navegador y lo valida al leerlo (un dato dañado nunca llega al editor). */
import { isPhotoDataUrl } from '../neon/storage';
import { clampWallWidth } from '../neon/walls';
import {
  LED_COLORS,
  clampLogoWidth,
  clampMargin,
  clampSize,
  clampTextHeight,
  defaultSign,
  isFont,
  isHardware,
  isHex,
  isLighting,
  isLogoMode,
  isMaterial,
  isMounting,
  isPlateShape,
  isRim,
} from './catalog';
import { normalizeRotation } from './plate';
import type { AcrylicSign, Plate, Point, SignLogo, SignText } from './types';

export const STORAGE_KEY = 'atlastech:acrilico:v1';
export const MAX_TEXTS = 12;
export const MAX_TEXT_CHARS = 40;

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const clampPos = (v: unknown) => (num(v) ? Math.max(-400, Math.min(400, v)) : 0);
const pick = <T,>(v: unknown, ok: (x: unknown) => x is T, fallback: T): T => (ok(v) ? v : fallback);

const parseText = (raw: unknown): SignText | null => {
  const t = raw as Partial<SignText> | null;
  if (!t || typeof t.id !== 'string' || !t.id || t.id.length > 64 || typeof t.text !== 'string') return null;
  return {
    id: t.id,
    text: t.text.slice(0, MAX_TEXT_CHARS),
    font: pick(t.font, isFont, 'josefin'),
    heightCm: clampTextHeight(num(t.heightCm) ? t.heightCm : 10),
    x: clampPos(t.x),
    y: clampPos(t.y),
    material: pick(t.material, isMaterial, 'negro'),
    ...(isHex(t.color) ? { color: t.color } : {}),
    thicknessMm: num(t.thicknessMm) ? Math.max(1, Math.min(50, Math.round(t.thicknessMm))) : 5,
    ...(normalizeRotation(t.rotation) ? { rotation: normalizeRotation(t.rotation) } : {}),
  };
};

const parsePlate = (raw: unknown, base: Plate): Plate => {
  const p = (raw ?? {}) as Partial<Plate>;
  return {
    shape: pick(p.shape, isPlateShape, base.shape),
    widthCm: clampSize(num(p.widthCm) ? p.widthCm : base.widthCm),
    heightCm: clampSize(num(p.heightCm) ? p.heightCm : base.heightCm),
    material: pick(p.material, isMaterial, base.material),
    ...(isHex(p.color) ? { color: p.color } : {}),
    thicknessMm: num(p.thicknessMm) ? Math.max(2, Math.min(20, Math.round(p.thicknessMm))) : base.thicknessMm,
    marginCm: clampMargin(num(p.marginCm) ? p.marginCm : base.marginCm),
    rim: pick(p.rim, isRim, base.rim),
  };
};

const MAX_LOGO_POLYS = 400;
const MAX_LOGO_POINTS = 4000;

/** Formas normalizadas de la imagen: listas de puntos finitos y acotados, con un tope total. */
const parsePolys = (raw: unknown): Point[][] | undefined => {
  if (!Array.isArray(raw) || !raw.length || raw.length > MAX_LOGO_POLYS) return undefined;
  let total = 0;
  const out: Point[][] = [];
  for (const p of raw) {
    if (!Array.isArray(p) || p.length < 3) return undefined;
    total += p.length;
    if (total > MAX_LOGO_POINTS) return undefined;
    const poly: Point[] = [];
    for (const pt of p) {
      if (!Array.isArray(pt) || pt.length !== 2 || !num(pt[0]) || !num(pt[1]) || Math.abs(pt[0]) > 6 || Math.abs(pt[1]) > 60) return undefined;
      poly.push([pt[0], pt[1]]);
    }
    out.push(poly);
  }
  return out;
};

const parseLogo = (raw: unknown): SignLogo | undefined => {
  const l = raw as Partial<SignLogo> | null;
  if (!l || !isPhotoDataUrl(l.src) || !num(l.widthCm) || !num(l.aspect) || l.aspect <= 0) return undefined;
  const shape = parsePolys(l.shape);
  const outline = parsePolys(l.outline);
  const forms = shape && outline ? { shape, outline } : {};
  return {
    src: l.src,
    x: clampPos(l.x),
    y: clampPos(l.y),
    widthCm: clampLogoWidth(l.widthCm),
    aspect: Math.min(10, Math.max(0.1, l.aspect)),
    mode: isLogoMode(l.mode) ? l.mode : 'impreso',
    material: isMaterial(l.material) ? l.material : 'blanco',
    ...(isHex(l.color) ? { color: l.color } : {}),
    ...(isHex(l.tint) ? { tint: l.tint } : l.grayscale === true ? { grayscale: true } : {}),
    thicknessMm: num(l.thicknessMm) ? Math.max(2, Math.min(30, Math.round(l.thicknessMm))) : 5,
    ...(normalizeRotation(l.rotation) ? { rotation: normalizeRotation(l.rotation) } : {}),
    ...forms,
  };
};

export const parseSign = (raw: unknown): AcrylicSign | null => {
  const s = raw as Partial<AcrylicSign> | null;
  if (!s || typeof s !== 'object' || !Array.isArray(s.texts)) return null;
  const base = defaultSign();
  const texts = s.texts.slice(0, MAX_TEXTS).map(parseText).filter((t): t is SignText => !!t);
  const logo = parseLogo(s.logo);
  return {
    plate: parsePlate(s.plate, base.plate),
    texts,
    ...(logo ? { logo } : {}),
    mounting: pick(s.mounting, isMounting, base.mounting),
    doubleSided: s.doubleSided === true,
    lighting: pick(s.lighting, isLighting, base.lighting),
    ledColor: isHex(s.ledColor) ? s.ledColor : LED_COLORS[0].hex,
    hardware: pick(s.hardware, isHardware, base.hardware),
    wallId: typeof s.wallId === 'string' && s.wallId.length <= 64 ? s.wallId : base.wallId,
    ...(isPhotoDataUrl(s.wallPhoto) ? { wallPhoto: s.wallPhoto, wallPhotoWidthCm: clampWallWidth(num(s.wallPhotoWidthCm) ? s.wallPhotoWidthCm : 200) } : {}),
  };
};

export const loadSign = (storage: Storage): AcrylicSign | null => {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    return raw ? parseSign(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
};

export const saveSign = (storage: Storage, sign: AcrylicSign): void => {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(sign));
  } catch {
    // Sin espacio (fotos grandes): se intenta sin las fotos.
    try {
      const { wallPhoto: _w, logo: _l, ...rest } = sign;
      storage.setItem(STORAGE_KEY, JSON.stringify({ ...rest, wallId: rest.wallId === 'propia' ? 'blanca' : rest.wallId }));
    } catch {
      // Sin almacenamiento: el diseño solo dura esta visita.
    }
  }
};

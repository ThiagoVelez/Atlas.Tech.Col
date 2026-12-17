/** Opciones de Acrílico Studio 3D: acabados, fuentes, formas, montajes e iluminación, con sus nombres. */
import type { AcrylicSign, FontId, HardwareFinish, Lighting, LogoMode, MaterialId, Mounting, PlateShape, RimId, SignText } from './types';

export type MaterialInfo = { id: MaterialId; label: string; hex: string; metal: boolean; opacity: number };

export const MATERIALS: readonly MaterialInfo[] = [
  { id: 'transparente', label: 'Transparente', hex: '#e8f4f2', metal: false, opacity: 0.22 },
  { id: 'blanco', label: 'Blanco', hex: '#f7f7f5', metal: false, opacity: 1 },
  { id: 'negro', label: 'Negro', hex: '#141414', metal: false, opacity: 1 },
  { id: 'color', label: 'Color', hex: '#b46a4e', metal: false, opacity: 1 },
  { id: 'espejo-dorado', label: 'Espejo dorado', hex: '#d9b25a', metal: true, opacity: 1 },
  { id: 'espejo-plata', label: 'Espejo plateado', hex: '#d6d9dc', metal: true, opacity: 1 },
  { id: 'oro-rosa', label: 'Oro rosa', hex: '#d8a08e', metal: true, opacity: 1 },
];

const MATERIAL_BY_ID = new Map(MATERIALS.map((m) => [m.id, m]));
export const isMaterial = (v: unknown): v is MaterialId => typeof v === 'string' && MATERIAL_BY_ID.has(v as MaterialId);
export const materialInfo = (id: MaterialId): MaterialInfo => MATERIAL_BY_ID.get(id) ?? MATERIALS[1];

const HEX = /^#[0-9a-f]{6}$/i;
export const isHex = (v: unknown): v is string => typeof v === 'string' && HEX.test(v);

/** Color con el que se pinta un acabado (el elegido por el cliente si es 'color'). */
export const materialHex = (id: MaterialId, color?: string): string => (id === 'color' && isHex(color) ? color : materialInfo(id).hex);

export const materialLabel = (id: MaterialId, color?: string): string =>
  id === 'color' && isHex(color) ? `Color ${color.toUpperCase()}` : materialInfo(id).label;

export type FontInfo = { id: FontId; label: string; kind: 'Manuscrita' | 'Serif' | 'Sans' };

/** Fuentes libres (OFL) servidas desde el propio sitio. */
export const FONTS: readonly FontInfo[] = [
  { id: 'kaushan', label: 'Pincel', kind: 'Manuscrita' },
  { id: 'great-vibes', label: 'Caligrafía', kind: 'Manuscrita' },
  { id: 'allura', label: 'Firma', kind: 'Manuscrita' },
  { id: 'dancing', label: 'Cursiva', kind: 'Manuscrita' },
  { id: 'playfair', label: 'Elegante', kind: 'Serif' },
  { id: 'cinzel', label: 'Clásica', kind: 'Serif' },
  { id: 'josefin', label: 'Moderna', kind: 'Sans' },
  { id: 'montserrat', label: 'Geométrica', kind: 'Sans' },
  { id: 'bebas', label: 'Condensada', kind: 'Sans' },
];
const FONT_IDS = new Set(FONTS.map((f) => f.id));
export const isFont = (v: unknown): v is FontId => typeof v === 'string' && FONT_IDS.has(v as FontId);
export const fontLabel = (id: FontId) => FONTS.find((f) => f.id === id)?.label ?? id;

export const PLATE_SHAPES: readonly { id: PlateShape; label: string; hint: string }[] = [
  { id: 'circulo', label: 'Redonda', hint: 'Disco del diámetro que elijas' },
  { id: 'rectangulo', label: 'Rectangular', hint: 'Esquinas rectas' },
  { id: 'redondeado', label: 'Esquinas suaves', hint: 'Rectángulo con esquinas redondeadas' },
  { id: 'ovalo', label: 'Óvalo', hint: 'Elipse del ancho y alto que elijas' },
  { id: 'ajustado', label: 'Ajustada', hint: 'Acrílico a la medida: rectángulo justo alrededor de las letras' },
  { id: 'silueta', label: 'Silueta', hint: 'Acrílico a la medida: se corta con la forma de las letras' },
  { id: 'ninguna', label: 'Sin placa', hint: 'Letras sueltas (corpóreas) directo a la pared' },
];
const SHAPE_IDS = new Set(PLATE_SHAPES.map((s) => s.id));
export const isPlateShape = (v: unknown): v is PlateShape => typeof v === 'string' && SHAPE_IDS.has(v as PlateShape);
export const plateShapeLabel = (id: PlateShape) => PLATE_SHAPES.find((s) => s.id === id)?.label ?? id;
/** La medida la deciden las letras (acrílico a la medida o letras sueltas). */
export const isFittedShape = (s: PlateShape) => s === 'ajustado' || s === 'silueta' || s === 'ninguna';

export const MOUNTINGS: readonly { id: Mounting; label: string; hint: string }[] = [
  { id: 'pared', label: 'Pegado a la pared', hint: 'Con cinta doble faz, sin separación' },
  { id: 'separadores', label: 'Con separadores', hint: 'Separado de la pared con dilatadores metálicos' },
  { id: 'bandera', label: 'Bandera', hint: 'Sale de la pared con un brazo metálico' },
  { id: 'techo', label: 'Colgado del techo', hint: 'Cuelga de guayas de acero' },
];
const MOUNTING_IDS = new Set(MOUNTINGS.map((m) => m.id));
export const isMounting = (v: unknown): v is Mounting => typeof v === 'string' && MOUNTING_IDS.has(v as Mounting);
export const mountingLabel = (id: Mounting) => MOUNTINGS.find((m) => m.id === id)?.label ?? id;
/** Se ve por los dos lados: puede llevar doble cara. */
export const canBeDoubleSided = (m: Mounting) => m === 'bandera' || m === 'techo';

/**
 * Lleva de verdad doble cara: se ve por los dos lados y hay una placa que separa las caras. Sin placa
 * (letras sueltas) las dos caras quedarían en el mismo lugar y se mezclarían: es una sola pieza, que
 * por detrás se lee al revés.
 */
export const hasTwoFaces = (sign: Pick<AcrylicSign, 'doubleSided' | 'mounting' | 'plate'>) =>
  sign.doubleSided && canBeDoubleSided(sign.mounting) && sign.plate.shape !== 'ninguna';

export const LOGO_MODES: readonly { id: LogoMode; label: string; hint: string }[] = [
  { id: 'impreso', label: 'Impresa', hint: 'Impresión UV sobre la placa' },
  { id: 'cortado', label: 'Impresa y cortada', hint: 'A color, cortada con la silueta del dibujo' },
  { id: 'relieve', label: 'Acrílico con su forma', hint: 'Cortada en el material elegido, como las letras' },
];
export const isLogoMode = (v: unknown): v is LogoMode => LOGO_MODES.some((m) => m.id === v);
export const logoModeLabel = (id: LogoMode) => LOGO_MODES.find((m) => m.id === id)?.label ?? id;
/** Sin placa no hay dónde imprimirla: se corta con su silueta. */
export const effectiveLogoMode = (mode: LogoMode, shape: PlateShape, hasOutline: boolean): LogoMode =>
  mode === 'relieve' && !hasOutline ? 'cortado' : mode === 'impreso' && shape === 'ninguna' ? 'cortado' : mode;

export const LIGHTINGS: readonly { id: Lighting; label: string; hint: string }[] = [
  { id: 'ninguna', label: 'Sin luz', hint: 'Acrílico sin iluminación' },
  { id: 'halo', label: 'Retroiluminado', hint: 'LED detrás de las letras: un halo de luz alrededor' },
  { id: 'caja', label: 'Caja de luz', hint: 'La placa brilla por dentro y las letras resaltan' },
];
const LIGHTING_IDS = new Set(LIGHTINGS.map((l) => l.id));
export const isLighting = (v: unknown): v is Lighting => typeof v === 'string' && LIGHTING_IDS.has(v as Lighting);
export const lightingLabel = (id: Lighting) => LIGHTINGS.find((l) => l.id === id)?.label ?? id;

export const RIMS: readonly { id: RimId; label: string }[] = [
  { id: 'ninguno', label: 'Sin aro' },
  { id: 'plata', label: 'Aro plateado' },
  { id: 'dorado', label: 'Aro dorado' },
  { id: 'negro', label: 'Aro negro' },
];
export const isRim = (v: unknown): v is RimId => RIMS.some((r) => r.id === v);

export const HARDWARE: readonly { id: HardwareFinish; label: string; hex: string }[] = [
  { id: 'plata', label: 'Plateado', hex: '#c4c7ca' },
  { id: 'dorado', label: 'Dorado', hex: '#d4af37' },
  { id: 'negro', label: 'Negro', hex: '#1a1a1a' },
];
export const isHardware = (v: unknown): v is HardwareFinish => HARDWARE.some((h) => h.id === v);
export const hardwareHex = (id: HardwareFinish) => HARDWARE.find((h) => h.id === id)?.hex ?? HARDWARE[0].hex;

export const LED_COLORS: readonly { hex: string; label: string }[] = [
  { hex: '#fff6e5', label: 'Blanco cálido' },
  { hex: '#ffffff', label: 'Blanco frío' },
  { hex: '#00d26a', label: 'Verde' },
  { hex: '#ff4fa3', label: 'Rosado' },
  { hex: '#3d8bff', label: 'Azul' },
];

export const PLATE_THICKNESSES_MM = [3, 5, 8, 10] as const;
export const LETTER_THICKNESSES_MM = [3, 5, 10, 20, 30] as const;
/** Fondo de la caja de luz (placa con aro). */
export const LIGHTBOX_DEPTH_CM = 8;

export const MIN_SIZE_CM = 10;
export const MAX_SIZE_CM = 400;
export const MIN_TEXT_CM = 2;
export const MAX_TEXT_CM = 150;
export const MIN_MARGIN_CM = 2;
export const MAX_MARGIN_CM = 5;

const clamp = (v: number, lo: number, hi: number, fallback: number) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback);
export const clampSize = (cm: number) => Math.round(clamp(cm, MIN_SIZE_CM, MAX_SIZE_CM, 60));
export const clampTextHeight = (cm: number) => Math.round(clamp(cm, MIN_TEXT_CM, MAX_TEXT_CM, 10) * 2) / 2;
export const clampLogoWidth = (cm: number) => Math.round(clamp(cm, 3, 300, 30) * 2) / 2;
export const clampMargin = (cm: number) => Math.round(clamp(cm, MIN_MARGIN_CM, MAX_MARGIN_CM, 3));

export const newTextId = () => `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const newText = (partial: Partial<SignText> = {}): SignText => ({
  id: newTextId(),
  text: 'Tu marca',
  font: 'kaushan',
  heightCm: 12,
  x: 0,
  y: 0,
  material: 'negro',
  thicknessMm: 5,
  ...partial,
});

export const defaultSign = (wallId = 'blanca'): AcrylicSign => ({
  plate: { shape: 'circulo', widthCm: 80, heightCm: 80, material: 'blanco', thicknessMm: 5, marginCm: 3, rim: 'ninguno' },
  texts: [newText({ text: 'Tu marca', heightCm: 16, y: -4 }), newText({ text: 'Centro de belleza', font: 'josefin', heightCm: 4, y: 10 })],
  mounting: 'separadores',
  doubleSided: false,
  lighting: 'ninguna',
  ledColor: LED_COLORS[0].hex,
  hardware: 'plata',
  wallId,
});

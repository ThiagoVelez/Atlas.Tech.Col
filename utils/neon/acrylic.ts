/**
 * Lámina de acrílico del cartel: su forma, su medida y el centrado del diseño.
 * Todo en centímetros, con el origen arriba a la izquierda del tablero.
 */
import { hasAcrylic } from './colors';
import { designBounds } from './geometry';
import type { AcrylicShape, NeonDesign } from './types';

export const ACRYLIC_SHAPES: readonly { id: AcrylicShape; label: string }[] = [
  { id: 'tablero', label: 'Tablero completo' },
  { id: 'ajustado', label: 'Ajustado' },
  { id: 'silueta', label: 'Silueta' },
];

export const MIN_ACRYLIC_MARGIN_CM = 2;
export const MAX_ACRYLIC_MARGIN_CM = 5;
const DEFAULT_ACRYLIC_MARGIN_CM = 3;
/** Medio ancho del neón flex (1 cm). */
const TUBE_HALF_CM = 0.5;

/** Forma de la lámina. Con la foto del cliente también se puede cortar a la medida del neón (la foto se recorta igual). */
export const acrylicShape = (design: NeonDesign): AcrylicShape =>
  design.acrylicShape === 'ajustado' || design.acrylicShape === 'silueta' ? design.acrylicShape : 'tablero';

export const acrylicMargin = (design: NeonDesign): number => {
  const m = design.acrylicMarginCm;
  if (typeof m !== 'number' || !Number.isFinite(m)) return DEFAULT_ACRYLIC_MARGIN_CM;
  return Math.min(MAX_ACRYLIC_MARGIN_CM, Math.max(MIN_ACRYLIC_MARGIN_CM, Math.round(m)));
};

export type CmRect = { x: number; y: number; w: number; h: number };

/** Rectángulo que ocupa la lámina (en la silueta, el rectángulo que la contiene). */
export const acrylicRect = (design: NeonDesign): CmRect => {
  const full = { x: 0, y: 0, w: design.widthCm, h: design.heightCm };
  if (acrylicShape(design) === 'tablero') return full;
  const b = designBounds(design);
  if (!b) return full;
  const pad = acrylicMargin(design) + TUBE_HALF_CM;
  return { x: b.minX - pad, y: b.minY - pad, w: b.maxX - b.minX + pad * 2, h: b.maxY - b.minY + pad * 2 };
};

/** Ancho del trazo con el que se recorta la silueta: el margen a cada lado más el tubo. */
export const silhouetteWidthCm = (design: NeonDesign): number => (acrylicMargin(design) + TUBE_HALF_CM) * 2;

/** Montaje para el PDF. */
export const acrylicLabel = (design: NeonDesign): string => {
  if (!hasAcrylic(design)) return 'Sin acrílico, directo a la pared';
  const shape = acrylicShape(design);
  if (design.basePhoto) {
    if (shape === 'tablero' || !designBounds(design)) return 'Sobre el acrílico del cliente (foto)';
    return `Acrílico del cliente (foto) ${shape === 'ajustado' ? 'ajustado al neón' : 'cortado con la forma del neón'}, ${acrylicMargin(design)} cm de margen`;
  }
  if (shape === 'tablero' || !designBounds(design)) return 'Acrílico transparente del tamaño del cartel';
  const kind = shape === 'ajustado' ? 'ajustado a las letras' : 'con la silueta de las letras';
  return `Acrílico ${kind}, ${acrylicMargin(design)} cm de margen`;
};

/** Medida de la lámina para el PDF (null sin acrílico). */
export const acrylicSizeLabel = (design: NeonDesign): string | null => {
  if (!hasAcrylic(design)) return null;
  const r = acrylicRect(design);
  return `${Math.round(r.w)} x ${Math.round(r.h)} cm`;
};

/** Mueve todo el neón para que quede en el centro del tablero. Sin neón, devuelve el mismo diseño. */
export const centerDesign = (design: NeonDesign): NeonDesign => {
  const b = designBounds(design);
  if (!b) return design;
  const dx = design.widthCm / 2 - (b.minX + b.maxX) / 2;
  const dy = design.heightCm / 2 - (b.minY + b.maxY) / 2;
  if (Math.abs(dx) < 1e-9 && Math.abs(dy) < 1e-9) return design;
  return {
    ...design,
    strokes: design.strokes.map((s) => ({ ...s, points: s.points.map(([x, y]) => [x + dx, y + dy] as [number, number]) })),
    texts: design.texts.map((t) => ({ ...t, x: t.x + dx, y: t.y + dy })),
    ...(design.icons ? { icons: design.icons.map((i) => ({ ...i, x: i.x + dx, y: i.y + dy })) } : {}),
  };
};

/**
 * Copia al diseño nuevo (por ejemplo el de Esmeralda) el montaje que ya se había elegido. Si hay foto
 * del acrílico del cliente, también la foto y la medida del cartel (que es la de la foto).
 */
export const keepMounting = (from: NeonDesign, to: NeonDesign): NeonDesign => ({
  ...to,
  ...(from.basePhoto ? { basePhoto: from.basePhoto, widthCm: from.widthCm, heightCm: from.heightCm } : {}),
  ...(from.wallPhoto ? { wallPhoto: from.wallPhoto, wallPhotoWidthCm: from.wallPhotoWidthCm } : {}),
  ...(from.acrylic !== undefined ? { acrylic: from.acrylic } : {}),
  ...(from.acrylicShape !== undefined ? { acrylicShape: from.acrylicShape } : {}),
  ...(from.acrylicMarginCm !== undefined ? { acrylicMarginCm: from.acrylicMarginCm } : {}),
});

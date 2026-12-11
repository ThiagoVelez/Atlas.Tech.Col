/** Colores de neón flex que se fabrican en el local, y valores por defecto del diseño. */
import type { NeonColorId, NeonDesign } from './types';

/**
 * Los diez colores del tablero de neón flex 12 V del local, en su orden. El hex es el tono del tubo
 * encendido. Los ids no cambian (los diseños guardados los usan): "rosado" es el Fucsia, "blanco-frio" el
 * Blanco y "blanco-calido" el Cálido.
 */
export const NEON_COLORS: readonly { id: NeonColorId; label: string; hex: string }[] = [
  { id: 'rojo', label: 'Rojo', hex: '#ff2a2a' },
  { id: 'morado', label: 'Morado', hex: '#b98cff' },
  { id: 'rosado', label: 'Fucsia', hex: '#ff6fd0' },
  { id: 'azul', label: 'Azul', hex: '#1e6bff' },
  { id: 'azul-hielo', label: 'Azul hielo', hex: '#8fb0ff' },
  { id: 'verde', label: 'Verde', hex: '#3dff78' },
  { id: 'naranja', label: 'Naranja', hex: '#ff5f3d' },
  { id: 'amarillo', label: 'Amarillo', hex: '#f7ec2a' },
  { id: 'blanco-frio', label: 'Blanco', hex: '#f2f7ff' },
  { id: 'blanco-calido', label: 'Cálido', hex: '#ffd88a' },
];

const BY_ID = new Map(NEON_COLORS.map((c) => [c.id as string, c]));

export const isNeonColor = (value: unknown): value is NeonColorId => typeof value === 'string' && BY_ID.has(value);

export const colorHex = (id: NeonColorId): string => BY_ID.get(id)?.hex ?? '#ffffff';

export const colorLabel = (id: NeonColorId): string => BY_ID.get(id)?.label ?? id;

export const MIN_WIDTH_CM = 20;
export const MAX_WIDTH_CM = 300;
export const DEFAULT_WIDTH_CM = 80;

/** Ancho del cartel en cm: entero entre 20 y 300; un valor inválido vuelve al de por defecto. */
export const clampWidth = (cm: number): number =>
  Number.isFinite(cm) ? Math.min(MAX_WIDTH_CM, Math.max(MIN_WIDTH_CM, Math.round(cm))) : DEFAULT_WIDTH_CM;

export const emptyDesign = (wallId = 'ladrillo'): NeonDesign => ({
  version: 1,
  widthCm: DEFAULT_WIDTH_CM,
  heightCm: 50,
  wallId,
  strokes: [],
  texts: [],
});

/** El cartel va sobre acrílico salvo que se haya desmarcado la casilla; con la foto del acrílico del cliente, siempre. */
export const hasAcrylic = (design: NeonDesign): boolean => design.acrylic !== false || !!design.basePhoto;

/** Sin trazos, textos ni íconos. */
export const isDesignEmpty = (design: NeonDesign): boolean =>
  design.strokes.length === 0 && design.texts.length === 0 && (design.icons ?? []).length === 0;

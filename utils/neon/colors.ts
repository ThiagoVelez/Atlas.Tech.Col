/** Colores de neón flex que se fabrican en el local, y valores por defecto del diseño. */
import type { NeonColorId, NeonDesign } from './types';

export const NEON_COLORS: readonly { id: NeonColorId; label: string; hex: string }[] = [
  { id: 'blanco-frio', label: 'Blanco frío', hex: '#f2f7ff' },
  { id: 'blanco-calido', label: 'Blanco cálido', hex: '#ffe6b8' },
  { id: 'rojo', label: 'Rojo', hex: '#ff2a2a' },
  { id: 'rosado', label: 'Rosado', hex: '#ff4fd8' },
  { id: 'naranja', label: 'Naranja', hex: '#ff7a1a' },
  { id: 'amarillo', label: 'Amarillo', hex: '#ffe11a' },
  { id: 'verde', label: 'Verde', hex: '#2bff6a' },
  { id: 'azul-hielo', label: 'Azul hielo', hex: '#6fe8ff' },
  { id: 'azul', label: 'Azul', hex: '#2a6bff' },
  { id: 'morado', label: 'Morado', hex: '#a74bff' },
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

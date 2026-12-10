/**
 * Modelo del cartel de Neón Studio 3D. Todo se mide en centímetros, con el origen arriba a
 * la izquierda del cartel y la y hacia abajo (como en el tablero SVG).
 */
export type Point = [number, number];

export type NeonColorId =
  | 'blanco-frio'
  | 'blanco-calido'
  | 'rojo'
  | 'rosado'
  | 'naranja'
  | 'amarillo'
  | 'verde'
  | 'azul-hielo'
  | 'azul'
  | 'morado';

export type TextStyle = 'recta' | 'cursiva';

export type NeonStroke = { id: string; color: NeonColorId; points: Point[] };

/** Texto en neón: (x, y) es la esquina superior izquierda y sizeCm el alto de una mayúscula. */
export type NeonText = { id: string; content: string; x: number; y: number; sizeCm: number; color: NeonColorId; style: TextStyle };

export type NeonDesign = {
  version: 1;
  widthCm: number;
  heightCm: number;
  wallId: string;
  strokes: NeonStroke[];
  texts: NeonText[];
  /** Montado sobre lámina de acrílico transparente; si falta, sí (diseños anteriores a la casilla). */
  acrylic?: boolean;
};

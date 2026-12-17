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

/** Fuentes de trazo (Hershey). Las dos primeras son las originales; el resto se agregó después. */
export type TextStyle = 'recta' | 'cursiva' | 'manuscrita' | 'elegante' | 'clasica' | 'gotica';

/**
 * Nodo de un trazo vectorial: el punto `p` y sus manijas de entrada `i` y salida `o` (en cm, como en
 * Illustrator; una manija igual a `p` no curva). `corner`: las manijas se mueven por separado.
 */
export type VectorNode = { p: Point; i: Point; o: Point; corner?: boolean };

/**
 * Trazo de neón. `points` es el tubo (lo que usan la vista 3D, los metros y el PDF). Si se editó como
 * vector, `nodes` guarda sus curvas (y `closed` si se cierra sobre sí mismo); `points` es su curva muestreada.
 */
export type NeonStroke = { id: string; color: NeonColorId; points: Point[]; nodes?: VectorNode[]; closed?: boolean };

/** Texto en neón: (x, y) es la esquina superior izquierda y sizeCm el alto de una mayúscula. */
export type NeonText = {
  id: string;
  content: string;
  x: number;
  y: number;
  sizeCm: number;
  color: NeonColorId;
  style: TextStyle;
  /** Color de cada letra (por posición en content); null o ausente = el color del texto. */
  charColors?: (NeonColorId | null)[];
  /** Fuente de cada letra (por posición en content); null o ausente = la fuente del texto. */
  charStyles?: (TextStyle | null)[];
  /**
   * Texto en arco: radio (cm) del círculo que sigue, medido a media altura de las letras. Positivo =
   * arco arriba (la parte de arriba de un aro), negativo = arco abajo. Ausente o 0 = texto recto.
   * En arco, (x, y) sigue siendo el inicio y la parte de arriba de la letra del medio.
   */
  arcCm?: number;
  /** Giro en grados alrededor del centro del texto (positivo = horario). Ausente = recto. */
  rotation?: number;
};

/** Ícono de línea del catálogo: (x, y) es la esquina superior izquierda de un cuadrado de sizeCm. */
export type NeonIcon = {
  id: string;
  icon: string;
  x: number;
  y: number;
  sizeCm: number;
  color: NeonColorId;
  /** Color de cada parte del ícono (índice de su tubo, ver iconUnitPaths); null o ausente = el color del ícono. */
  partColors?: (NeonColorId | null)[];
  /** Giro en grados alrededor del centro del ícono (positivo = horario). Ausente = recto. */
  rotation?: number;
};

export type NeonDesign = {
  version: 1;
  widthCm: number;
  heightCm: number;
  wallId: string;
  strokes: NeonStroke[];
  texts: NeonText[];
  /** Íconos del catálogo; los diseños guardados antes de los íconos no lo traen. */
  icons?: NeonIcon[];
  /** Montado sobre lámina de acrílico transparente; si falta, sí (diseños anteriores a la casilla). */
  acrylic?: boolean;
  /** Forma de la lámina: todo el tablero, rectángulo ajustado al neón o cortada con la silueta. Por defecto, tablero. */
  acrylicShape?: AcrylicShape;
  /** Margen del acrílico alrededor del neón en las formas ajustadas, de 2 a 5 cm (por defecto 3). */
  acrylicMarginCm?: number;
  /**
   * Foto del cartel de acrílico del cliente (data URL JPEG/PNG/WebP), que ocupa todo el tablero:
   * el local acomoda el neón flex encima. Sin foto, el cartel va directo sobre la pared.
   */
  basePhoto?: string;
  /** Foto de la pared del cliente (data URL); se usa cuando wallId es 'propia'. */
  wallPhoto?: string;
  /** Ancho real (cm) que cubre la foto de la pared del cliente; por defecto 200. */
  wallPhotoWidthCm?: number;
};

export type AcrylicShape = 'tablero' | 'ajustado' | 'silueta';

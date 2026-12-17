/**
 * Cartel de acrílico de Acrílico Studio 3D. Todo en centímetros, con el origen en el centro del
 * cartel, x hacia la derecha e y hacia abajo (como el tablero).
 */
export type Point = [number, number];

/** Acabados del acrílico (placa y letras). */
export type MaterialId = 'transparente' | 'blanco' | 'negro' | 'color' | 'espejo-dorado' | 'espejo-plata' | 'oro-rosa';

export type FontId =
  | 'kaushan'
  | 'great-vibes'
  | 'allura'
  | 'dancing'
  | 'playfair'
  | 'cinzel'
  | 'josefin'
  | 'montserrat'
  | 'bebas';

export type SignText = {
  id: string;
  text: string;
  font: FontId;
  /** Alto real de la palabra (de lo más alto a lo más bajo de las letras). */
  heightCm: number;
  /** Centro de la palabra. */
  x: number;
  y: number;
  material: MaterialId;
  /** Color cuando el material es 'color'. */
  color?: string;
  /** Espesor de la letra en milímetros (cuánto sobresale). */
  thicknessMm: number;
};

/** Logo o dibujo impreso (UV) sobre la placa. */
export type SignLogo = { src: string; x: number; y: number; widthCm: number; aspect: number };

/**
 * Forma de la placa. 'ninguna': letras sueltas sobre la pared. 'ajustado' y 'silueta' son el acrílico
 * a la medida (como en Neón Studio 3D): un rectángulo justo o la forma de las letras, con su margen.
 */
export type PlateShape = 'ninguna' | 'circulo' | 'rectangulo' | 'redondeado' | 'ovalo' | 'ajustado' | 'silueta';

export type RimId = 'ninguno' | 'plata' | 'dorado' | 'negro';

export type Plate = {
  shape: PlateShape;
  widthCm: number;
  heightCm: number;
  material: MaterialId;
  color?: string;
  thicknessMm: number;
  /** Margen del acrílico a la medida (ajustado y silueta). */
  marginCm: number;
  /** Canto o aro metálico alrededor de la placa (el de las cajas de luz). */
  rim: RimId;
};

/**
 * Cómo se instala: 'pared' pegado (cinta doble faz), 'separadores' con dilatadores metálicos,
 * 'bandera' saliendo de la pared con brazo metálico, 'techo' colgado con guayas.
 */
export type Mounting = 'pared' | 'separadores' | 'bandera' | 'techo';

/** 'halo': LED detrás de las letras (retroiluminado). 'caja': caja de luz, la placa brilla por dentro. */
export type Lighting = 'ninguna' | 'halo' | 'caja';

export type HardwareFinish = 'plata' | 'dorado' | 'negro';

export type AcrylicSign = {
  plate: Plate;
  texts: SignText[];
  logo?: SignLogo;
  mounting: Mounting;
  /** Lleva diseño por las dos caras (bandera o colgado del techo). */
  doubleSided: boolean;
  lighting: Lighting;
  ledColor: string;
  hardware: HardwareFinish;
  wallId: string;
  wallPhoto?: string;
  wallPhotoWidthCm?: number;
};

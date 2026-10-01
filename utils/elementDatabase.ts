// ============================================================
// BASE DE DATOS DE LOS 118 ELEMENTOS DE LA TABLA PERIÓDICA
// Colores CPK estándar internacional · Datos en español
// ============================================================

export type ElementCategory =
  | 'hydrogen' | 'nobleGas' | 'alkali' | 'alkalineEarth'
  | 'metalloid' | 'nonMetal' | 'halogen' | 'postTransitionMetal'
  | 'transitionMetal' | 'lanthanide' | 'actinide';

export interface ElementData {
  Z: number;
  symbol: string;
  name: string;           // Nombre en español
  mass: number;           // Masa atómica (g/mol)
  color: string;          // Color CPK hex
  radius: number;         // Radio de visualización 3D (unidades relativas)
  electronegativity: number | null;
  valences: number[];     // Valencias comunes
  category: ElementCategory;
  state: 'solid' | 'liquid' | 'gas' | 'unknown';
  description: string;
  period: number;
  group: number | null;
}

// Colores por categoría (para tabla periódica)
export const CATEGORY_COLORS: Record<ElementCategory, { bg: string; text: string; border: string }> = {
  hydrogen:           { bg: '#e0f2fe', text: '#0369a1', border: '#7dd3fc' },
  nobleGas:           { bg: '#cffafe', text: '#0e7490', border: '#67e8f9' },
  alkali:             { bg: '#fee2e2', text: '#b91c1c', border: '#fca5a5' },
  alkalineEarth:      { bg: '#fef3c7', text: '#92400e', border: '#fcd34d' },
  transitionMetal:    { bg: '#fce7f3', text: '#9d174d', border: '#f9a8d4' },
  postTransitionMetal:{ bg: '#dbeafe', text: '#1e40af', border: '#93c5fd' },
  metalloid:          { bg: '#d1fae5', text: '#065f46', border: '#6ee7b7' },
  nonMetal:           { bg: '#ecfccb', text: '#3f6212', border: '#a3e635' },
  halogen:            { bg: '#fef9c3', text: '#854d0e', border: '#fde047' },
  lanthanide:         { bg: '#ede9fe', text: '#5b21b6', border: '#c4b5fd' },
  actinide:           { bg: '#fce7f3', text: '#831843', border: '#f0abfc' },
};

export const CATEGORY_NAMES: Record<ElementCategory, string> = {
  hydrogen:           'Hidrógeno',
  nobleGas:           'Gas noble',
  alkali:             'Metal alcalino',
  alkalineEarth:      'Metal alcalinotérreo',
  transitionMetal:    'Metal de transición',
  postTransitionMetal:'Metal post-transición',
  metalloid:          'Metaloide',
  nonMetal:           'No metal',
  halogen:            'Halógeno',
  lanthanide:         'Lantánido',
  actinide:           'Actínido',
};

// Tabla periódica: layout[fila][columna] = número atómico (0 = vacío)
export const PERIODIC_TABLE_LAYOUT: (number | 0)[][] = [
  // P1    2    3    4    5    6    7    8    9   10   11   12   13   14   15   16   17   18
  [  1,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   2],
  [  3,   4,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,   5,   6,   7,   8,   9,  10],
  [ 11,  12,   0,   0,   0,   0,   0,   0,   0,   0,   0,   0,  13,  14,  15,  16,  17,  18],
  [ 19,  20,  21,  22,  23,  24,  25,  26,  27,  28,  29,  30,  31,  32,  33,  34,  35,  36],
  [ 37,  38,  39,  40,  41,  42,  43,  44,  45,  46,  47,  48,  49,  50,  51,  52,  53,  54],
  [ 55,  56, -57,  72,  73,  74,  75,  76,  77,  78,  79,  80,  81,  82,  83,  84,  85,  86], // -57 = marcador lantánidos
  [ 87,  88, -89, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 118], // -89 = marcador actínidos
  [  0,   0,  57,  58,  59,  60,  61,  62,  63,  64,  65,  66,  67,  68,  69,  70,  71,   0], // Lantánidos
  [  0,   0,  89,  90,  91,  92,  93,  94,  95,  96,  97,  98,  99, 100, 101, 102, 103,   0], // Actínidos
];

// ── DATOS DE ELEMENTOS ─────────────────────────────────────────────────────
const RAW: [number, string, string, number, string, number, number|null, ElementCategory, number[], 'solid'|'liquid'|'gas'|'unknown', number, number|null, string][] = [
  // Z, symbol, name_es, mass, cpk_color, radius_3d, electronegativity, category, valences, state, period, group, description
  // ── Período 1
  [  1, 'H',  'Hidrógeno',   1.008,  '#FFFFFF', 0.40, 2.20, 'hydrogen',           [1],       'gas',   1,  1, 'El elemento más abundante del universo. Base de toda química.'],
  [  2, 'He', 'Helio',       4.003,  '#D9FFFF', 0.50, null, 'nobleGas',           [],        'gas',   1, 18, 'Gas noble inerte. Segundo elemento más ligero.'],
  // ── Período 2
  [  3, 'Li', 'Litio',       6.941,  '#CC80FF', 0.82, 0.98, 'alkali',             [1],       'solid', 2,  1, 'Metal blando y ligero. Usado en baterías de litio.'],
  [  4, 'Be', 'Berilio',     9.012,  '#C2FF00', 0.75, 1.57, 'alkalineEarth',      [2],       'solid', 2,  2, 'Metal ligero y tóxico. Aleaciones de alta rigidez.'],
  [  5, 'B',  'Boro',       10.811,  '#FFB5B5', 0.73, 2.04, 'metalloid',          [3],       'solid', 2, 13, 'Metaloide. Clave en semiconductores y vidrio borosilicato.'],
  [  6, 'C',  'Carbono',    12.011,  '#404040', 0.77, 2.55, 'nonMetal',           [4],       'solid', 2, 14, 'Base de la química orgánica. Forma millones de compuestos.'],
  [  7, 'N',  'Nitrógeno',  14.007,  '#3050F8', 0.75, 3.04, 'nonMetal',           [3,5],     'gas',   2, 15, '78% de la atmósfera. Esencial en proteínas y ácidos nucleicos.'],
  [  8, 'O',  'Oxígeno',    15.999,  '#FF0D0D', 0.73, 3.44, 'nonMetal',           [2],       'gas',   2, 16, 'Esencial para la respiración. Segundo elemento más abundante en la corteza.'],
  [  9, 'F',  'Flúor',      18.998,  '#90E050', 0.71, 3.98, 'halogen',            [1],       'gas',   2, 17, 'Elemento más electronegativo. Muy reactivo.'],
  [ 10, 'Ne', 'Neón',       20.180,  '#B3E3F5', 0.54, null, 'nobleGas',           [],        'gas',   2, 18, 'Gas noble. Famoso por los letreros luminosos de color rojo-naranja.'],
  // ── Período 3
  [ 11, 'Na', 'Sodio',      22.990,  '#AB5CF2', 0.86, 0.93, 'alkali',             [1],       'solid', 3,  1, 'Metal alcalino suave. Clave en el equilibrio iónico del organismo.'],
  [ 12, 'Mg', 'Magnesio',   24.305,  '#8AFF00', 0.82, 1.31, 'alkalineEarth',      [2],       'solid', 3,  2, 'Metal ligero. Esencial en la clorofila y el metabolismo óseo.'],
  [ 13, 'Al', 'Aluminio',   26.982,  '#BFA6A6', 0.80, 1.61, 'postTransitionMetal',[3],       'solid', 3, 13, 'Metal más abundante en la corteza terrestre. Ligero y resistente.'],
  [ 14, 'Si', 'Silicio',    28.086,  '#F0C8A0', 0.78, 1.90, 'metalloid',          [4],       'solid', 3, 14, 'Metaloide base de la microelectrónica. Segundo elemento más abundante.'],
  [ 15, 'P',  'Fósforo',    30.974,  '#FF8000', 0.75, 2.19, 'nonMetal',           [3,5],     'solid', 3, 15, 'Clave en el ADN, ARN y el ATP. Esencial para los huesos.'],
  [ 16, 'S',  'Azufre',     32.065,  '#FFFF30', 0.73, 2.58, 'nonMetal',           [2,4,6],   'solid', 3, 16, 'No metal amarillo. Presente en proteínas y ácido sulfúrico.'],
  [ 17, 'Cl', 'Cloro',      35.453,  '#1FF01F', 0.71, 3.16, 'halogen',            [1],       'gas',   3, 17, 'Gas tóxico amarillo-verdoso. Usado en desinfección del agua.'],
  [ 18, 'Ar', 'Argón',      39.948,  '#80D1E3', 0.54, null, 'nobleGas',           [],        'gas',   3, 18, 'Gas noble inerte. El más abundante de los gases nobles en la atmósfera.'],
  // ── Período 4
  [ 19, 'K',  'Potasio',    39.098,  '#8F40D4', 0.90, 0.82, 'alkali',             [1],       'solid', 4,  1, 'Metal alcalino. Regula el potencial de membrana neuronal.'],
  [ 20, 'Ca', 'Calcio',     40.078,  '#3DFF00', 0.85, 1.00, 'alkalineEarth',      [2],       'solid', 4,  2, 'Principal mineral de huesos y dientes. Esencial en señalización celular.'],
  [ 21, 'Sc', 'Escandio',   44.956,  '#E6E6E6', 0.75, 1.36, 'transitionMetal',    [3],       'solid', 4,  3, 'Metal de transición raro. Aleaciones ligeras para aeronaves.'],
  [ 22, 'Ti', 'Titanio',    47.867,  '#BFC2C7', 0.75, 1.54, 'transitionMetal',    [2,3,4],   'solid', 4,  4, 'Metal resistente y biocompatible. Implantes médicos y aeronáutica.'],
  [ 23, 'V',  'Vanadio',    50.942,  '#A6A6AB', 0.75, 1.63, 'transitionMetal',    [2,3,4,5], 'solid', 4,  5, 'Metal de transición. Catalizador en producción de ácido sulfúrico.'],
  [ 24, 'Cr', 'Cromo',      51.996,  '#8A99C7', 0.75, 1.66, 'transitionMetal',    [2,3,6],   'solid', 4,  6, 'Metal duro. Cromado de superficies y aceros inoxidables.'],
  [ 25, 'Mn', 'Manganeso',  54.938,  '#9C7AC7', 0.75, 1.55, 'transitionMetal',    [2,3,4,7], 'solid', 4,  7, 'Metal esencial en enzimas antioxidantes. KMnO₄ es oxidante fuerte.'],
  [ 26, 'Fe', 'Hierro',     55.845,  '#E06633', 0.75, 1.83, 'transitionMetal',    [2,3],     'solid', 4,  8, 'Metal más usado. Hemoglobina en sangre. Base del acero.'],
  [ 27, 'Co', 'Cobalto',    58.933,  '#F090A0', 0.75, 1.88, 'transitionMetal',    [2,3],     'solid', 4,  9, 'Presente en la vitamina B₁₂. Aleaciones magnéticas.'],
  [ 28, 'Ni', 'Níquel',     58.693,  '#50D050', 0.75, 1.91, 'transitionMetal',    [2],       'solid', 4, 10, 'Metal duro resistente a la corrosión. Monedas y catálisis.'],
  [ 29, 'Cu', 'Cobre',      63.546,  '#C88033', 0.75, 1.90, 'transitionMetal',    [1,2],     'solid', 4, 11, 'Conductor eléctrico excelente. Esencial en enzimas del organismo.'],
  [ 30, 'Zn', 'Zinc',       65.38,   '#7D80B0', 0.74, 1.65, 'transitionMetal',    [2],       'solid', 4, 12, 'Metal esencial en enzimas. Recubrimiento anticorrosión (galvanizado).'],
  [ 31, 'Ga', 'Galio',      69.723,  '#C28F8F', 0.74, 1.81, 'postTransitionMetal',[3],       'solid', 4, 13, 'Metal con punto de fusión 29.8°C. Semiconductores (GaAs).'],
  [ 32, 'Ge', 'Germanio',   72.640,  '#668F8F', 0.73, 2.01, 'metalloid',          [4],       'solid', 4, 14, 'Metaloide semiconductor. Fibra óptica y detectores de rayos X.'],
  [ 33, 'As', 'Arsénico',   74.922,  '#BD80E3', 0.73, 2.18, 'metalloid',          [3,5],     'solid', 4, 15, 'Metaloide tóxico. Semiconductores III-V y pesticidas históricos.'],
  [ 34, 'Se', 'Selenio',    78.960,  '#FFA100', 0.73, 2.55, 'nonMetal',           [2,4,6],   'solid', 4, 16, 'No metal esencial en dosis traza. Células fotovoltaicas.'],
  [ 35, 'Br', 'Bromo',      79.904,  '#A62929', 0.73, 2.96, 'halogen',            [1],       'liquid',4, 17, 'Único halógeno líquido a temperatura ambiente. Retardantes de llama.'],
  [ 36, 'Kr', 'Kriptón',    83.798,  '#5CB8D1', 0.54, 3.00, 'nobleGas',           [],        'gas',   4, 18, 'Gas noble. Láseres de kriptón y lámparas de alta intensidad.'],
  // ── Período 5
  [ 37, 'Rb', 'Rubidio',    85.468,  '#702EB0', 0.96, 0.82, 'alkali',             [1],       'solid', 5,  1, 'Metal alcalino muy reactivo. Relojes atómicos de alta precisión.'],
  [ 38, 'Sr', 'Estroncio',  87.620,  '#00FF00', 0.87, 0.95, 'alkalineEarth',      [2],       'solid', 5,  2, 'Metal. Llamas rojas en pirotecnia. Sr-90 es residuo nuclear peligroso.'],
  [ 39, 'Y',  'Itrio',      88.906,  '#94FFFF', 0.78, 1.22, 'transitionMetal',    [3],       'solid', 5,  3, 'Metal usado en superconductores de alta temperatura (YBaCuO).'],
  [ 40, 'Zr', 'Circonio',   91.224,  '#94E0E0', 0.78, 1.33, 'transitionMetal',    [4],       'solid', 5,  4, 'Metal resistente a la corrosión. Reactores nucleares y joyería.'],
  [ 41, 'Nb', 'Niobio',     92.906,  '#73C2C9', 0.78, 1.60, 'transitionMetal',    [3,5],     'solid', 5,  5, 'Metal superconductor. Aceros de alta resistencia.'],
  [ 42, 'Mo', 'Molibdeno',  95.960,  '#54B5B5', 0.78, 2.16, 'transitionMetal',    [4,6],     'solid', 5,  6, 'Metal con punto de fusión muy alto. Enzimas como nitrogenasa.'],
  [ 43, 'Tc', 'Tecnecio',   98.000,  '#3B9E9E', 0.78, 1.90, 'transitionMetal',    [4,7],     'solid', 5,  7, 'Primer elemento artificial. Tc-99m es el isótopo médico más usado.'],
  [ 44, 'Ru', 'Rutenio',   101.070,  '#248F8F', 0.78, 2.20, 'transitionMetal',    [3,4],     'solid', 5,  8, 'Metal de platino. Catalizadores y electrónica de alta tecnología.'],
  [ 45, 'Rh', 'Rodio',     102.906,  '#0A7D8C', 0.78, 2.28, 'transitionMetal',    [3],       'solid', 5,  9, 'Metal escaso y valioso. Convertidores catalíticos de automóviles.'],
  [ 46, 'Pd', 'Paladio',   106.420,  '#006985', 0.78, 2.20, 'transitionMetal',    [2,4],     'solid', 5, 10, 'Metal catalizador. Absorbe hasta 900 veces su volumen en hidrógeno.'],
  [ 47, 'Ag', 'Plata',     107.868,  '#C0C0C0', 0.78, 1.93, 'transitionMetal',    [1],       'solid', 5, 11, 'Mejor conductor eléctrico y térmico. Propiedades antibacterianas.'],
  [ 48, 'Cd', 'Cadmio',    112.411,  '#FFD98F', 0.78, 1.69, 'transitionMetal',    [2],       'solid', 5, 12, 'Metal tóxico. Baterías Ni-Cd y recubrimientos anticorrosión.'],
  [ 49, 'In', 'Indio',     114.818,  '#A67573', 0.78, 1.78, 'postTransitionMetal',[3],       'solid', 5, 13, 'Metal blando. ITO (óxido de indio-estaño) en pantallas táctiles.'],
  [ 50, 'Sn', 'Estaño',    118.710,  '#668080', 0.78, 1.96, 'postTransitionMetal',[2,4],     'solid', 5, 14, 'Metal conocido desde la antigüedad. Aleaciones de bronce y soldaduras.'],
  [ 51, 'Sb', 'Antimonio', 121.760,  '#9E63B5', 0.78, 2.05, 'metalloid',          [3,5],     'solid', 5, 15, 'Metaloide. Retardantes de llama y aleaciones de baterías de plomo.'],
  [ 52, 'Te', 'Teluro',    127.600,  '#D47A00', 0.78, 2.10, 'metalloid',          [2,4,6],   'solid', 5, 16, 'Metaloide semiconductor. Discos ópticos (CD-RW) y paneles solares.'],
  [ 53, 'I',  'Yodo',      126.904,  '#940094', 0.74, 2.66, 'halogen',            [1,5,7],   'solid', 5, 17, 'Halógeno esencial para la tiroides. Antiséptico universal (yodo Lugol).'],
  [ 54, 'Xe', 'Xenón',     131.293,  '#429EB0', 0.54, 2.60, 'nobleGas',           [],        'gas',   5, 18, 'Gas noble. Anestésico de alta tecnología y propulsor iónico.'],
  // ── Período 6 (metales principales)
  [ 55, 'Cs', 'Cesio',     132.905,  '#57178F', 1.00, 0.79, 'alkali',             [1],       'solid', 6,  1, 'Metal más reactivo del grupo 1. Relojes atómicos de cesio.'],
  [ 56, 'Ba', 'Bario',     137.327,  '#00C900', 0.90, 0.89, 'alkalineEarth',      [2],       'solid', 6,  2, 'Metal. BaSO₄ como contraste en radiología. Llamas verdes en pirotecnia.'],
  [ 72, 'Hf', 'Hafnio',    178.490,  '#4DC2FF', 0.78, 1.30, 'transitionMetal',    [4],       'solid', 6,  4, 'Metal muy similar al circonio. Reactores nucleares y microelectrónica.'],
  [ 73, 'Ta', 'Tántalo',   180.948,  '#4DA6FF', 0.78, 1.50, 'transitionMetal',    [5],       'solid', 6,  5, 'Metal muy duro. Condensadores electrónicos y implantes quirúrgicos.'],
  [ 74, 'W',  'Wolframio', 183.840,  '#2194D6', 0.78, 2.36, 'transitionMetal',    [4,6],     'solid', 6,  6, 'Mayor punto de fusión (3422°C). Filamentos de bombillas y carburo de W.'],
  [ 75, 'Re', 'Renio',     186.207,  '#267DAB', 0.78, 1.90, 'transitionMetal',    [4,7],     'solid', 6,  7, 'Metal muy raro. Turbinas de aviación y catalizadores de reformado.'],
  [ 76, 'Os', 'Osmio',     190.230,  '#266696', 0.78, 2.20, 'transitionMetal',    [3,4],     'solid', 6,  8, 'Metal más denso del universo. Plumas estilográficas y equipos de precisión.'],
  [ 77, 'Ir', 'Iridio',    192.217,  '#175487', 0.78, 2.20, 'transitionMetal',    [3,4],     'solid', 6,  9, 'Metal más resistente a la corrosión. Iridio-192 en radioterapia.'],
  [ 78, 'Pt', 'Platino',   195.084,  '#D0D0E0', 0.78, 2.28, 'transitionMetal',    [2,4],     'solid', 6, 10, 'Metal noble catalizador. Cisplatino en quimioterapia anticancerígena.'],
  [ 79, 'Au', 'Oro',       196.967,  '#FFD123', 0.78, 2.54, 'transitionMetal',    [1,3],     'solid', 6, 11, 'Metal noble inerte. Mejor conductor eléctrico para microelectrónica.'],
  [ 80, 'Hg', 'Mercurio',  200.592,  '#B8B8D0', 0.78, 2.00, 'transitionMetal',    [1,2],     'liquid',6, 12, 'Único metal líquido a temperatura ambiente. Altamente tóxico.'],
  [ 81, 'Tl', 'Talio',     204.383,  '#A6544D', 0.78, 1.62, 'postTransitionMetal',[1,3],     'solid', 6, 13, 'Metal tóxico. Semiconductores de alta tecnología y detectores de rayos X.'],
  [ 82, 'Pb', 'Plomo',     207.200,  '#575961', 0.78, 2.33, 'postTransitionMetal',[2,4],     'solid', 6, 14, 'Metal pesado tóxico. Baterías de ácido-plomo y protección de radiación.'],
  [ 83, 'Bi', 'Bismuto',   208.980,  '#9E4FB5', 0.78, 2.02, 'postTransitionMetal',[3,5],     'solid', 6, 15, 'Metal de baja toxicidad para metales pesados. Subsalicilato de bismuto (Pepto-Bismol).'],
  [ 84, 'Po', 'Polonio',   209.000,  '#AB5C00', 0.78, 2.00, 'metalloid',          [2,4],     'solid', 6, 16, 'Elemento radiactivo. Descubierto por Marie Curie. Altamente tóxico.'],
  [ 85, 'At', 'Astato',    210.000,  '#754F45', 0.78, 2.20, 'halogen',            [1],       'solid', 6, 17, 'Halógeno radiactivo más inestable. Investigación en radioterapia alfa.'],
  [ 86, 'Rn', 'Radón',     222.000,  '#428296', 0.54, null, 'nobleGas',           [],        'gas',   6, 18, 'Gas noble radiactivo. Causa leucemia en exposición prolongada en edificios.'],
  // ── Período 7
  [ 87, 'Fr', 'Francio',   223.000,  '#420066', 1.00, 0.70, 'alkali',             [1],       'solid', 7,  1, 'Metal más inestable del grupo 1. Extremadamente radiactivo y escaso.'],
  [ 88, 'Ra', 'Radio',     226.000,  '#007D00', 0.90, 0.90, 'alkalineEarth',      [2],       'solid', 7,  2, 'Metal radiactivo. Descubierto por Marie Curie. Usado hist. en pintura luminiscente.'],
  [104, 'Rf', 'Rutherfordio',267.000,'#CC0059', 0.78, null, 'transitionMetal',    [4],       'unknown',7, 4, 'Elemento sintético superpesado. Solo átomos individuales producidos.'],
  [105, 'Db', 'Dubnio',    268.000,  '#D1004F', 0.78, null, 'transitionMetal',    [5],       'unknown',7, 5, 'Elemento sintético. Nombrado en honor al Instituto Dubna (Rusia).'],
  [106, 'Sg', 'Seaborgio',  271.000, '#D90045', 0.78, null, 'transitionMetal',    [6],       'unknown',7, 6, 'Nombrado en honor al físico Glenn T. Seaborg.'],
  [107, 'Bh', 'Bohrio',    272.000,  '#E00038', 0.78, null, 'transitionMetal',    [7],       'unknown',7, 7, 'Nombrado en honor al físico Niels Bohr.'],
  [108, 'Hs', 'Hasio',     270.000,  '#E6002E', 0.78, null, 'transitionMetal',    [8],       'unknown',7, 8, 'Nombrado por el estado de Hesse (Alemania).'],
  [109, 'Mt', 'Meitnerio', 278.000,  '#EB0026', 0.78, null, 'transitionMetal',    [9],       'unknown',7, 9, 'Nombrado en honor a la física Lise Meitner.'],
  [110, 'Ds', 'Darmstadtio',281.000, '#F0001C', 0.78, null, 'transitionMetal',    [10],      'unknown',7,10, 'Nombrado por la ciudad de Darmstadt (Alemania).'],
  [111, 'Rg', 'Röntgenio', 282.000,  '#F50012', 0.78, null, 'transitionMetal',    [11],      'unknown',7,11, 'Nombrado en honor al físico Wilhelm Röntgen.'],
  [112, 'Cn', 'Copernicio',285.000,  '#F80008', 0.78, null, 'transitionMetal',    [12],      'unknown',7,12, 'Nombrado en honor al astrónomo Nicolás Copérnico.'],
  [113, 'Nh', 'Nihonio',   286.000,  '#D6C850', 0.78, null, 'postTransitionMetal',[3],       'unknown',7,13, 'Primer elemento sintetizado en Asia (Japón). Nihon = Japón.'],
  [114, 'Fl', 'Flerovio',  289.000,  '#C0B000', 0.78, null, 'postTransitionMetal',[4],       'unknown',7,14, 'Nombrado por el Laboratorio Flerov de Dubna.'],
  [115, 'Mc', 'Moscovio',  290.000,  '#B09908', 0.78, null, 'postTransitionMetal',[3],       'unknown',7,15, 'Nombrado en honor a la región de Moscú.'],
  [116, 'Lv', 'Livermorio',293.000,  '#A08510', 0.78, null, 'postTransitionMetal',[2],       'unknown',7,16, 'Nombrado por el Laboratorio Nacional Lawrence Livermore (EEUU).'],
  [117, 'Ts', 'Teneso',    294.000,  '#A07020', 0.78, null, 'halogen',            [1],       'unknown',7,17, 'Nombrado en honor al estado de Tennessee (EEUU).'],
  [118, 'Og', 'Oganesón',  294.000,  '#907020', 0.78, null, 'nobleGas',           [],        'unknown',7,18, 'Elemento más pesado conocido. Nombrado por Yuri Oganessian.'],
  // ── Lantánidos (Z = 57–71)
  [ 57, 'La', 'Lantano',   138.905,  '#70D4FF', 0.80, 1.10, 'lanthanide',         [3],       'solid', 6, null,'Metal de transición interna. Catalizadores y óptica de alta tecnología.'],
  [ 58, 'Ce', 'Cerio',     140.116,  '#FFFFC7', 0.80, 1.12, 'lanthanide',         [3,4],     'solid', 6, null,'Lantánido más abundante. Encendedores (ferrocerio) y catálisis.'],
  [ 59, 'Pr', 'Praseodimio',140.908, '#D9FFC7', 0.80, 1.13, 'lanthanide',         [3],       'solid', 6, null,'Vidrios de protección para soldadores y lentes de cámaras.'],
  [ 60, 'Nd', 'Neodimio',  144.242,  '#C7FFC7', 0.80, 1.14, 'lanthanide',         [3],       'solid', 6, null,'Imanes Nd₂Fe₁₄B: los más potentes del mundo. Turbinas eólicas.'],
  [ 61, 'Pm', 'Prometio',  145.000,  '#A3FFC7', 0.80, 1.13, 'lanthanide',         [3],       'solid', 6, null,'Único lantánido sin isótopos estables. Baterías nucleares de satélites.'],
  [ 62, 'Sm', 'Samario',   150.360,  '#8FFFC7', 0.80, 1.17, 'lanthanide',         [2,3],     'solid', 6, null,'Imanes de alto rendimiento SmCo. Tratamientos de cáncer de hueso.'],
  [ 63, 'Eu', 'Europio',   151.964,  '#61FFC7', 0.80, 1.20, 'lanthanide',         [2,3],     'solid', 6, null,'Fósforos rojos en pantallas y billetes de euro (seguridad).'],
  [ 64, 'Gd', 'Gadolinio', 157.250,  '#45FFC7', 0.80, 1.20, 'lanthanide',         [3],       'solid', 6, null,'Agente de contraste en resonancia magnética (MRI). Alto momento magnético.'],
  [ 65, 'Tb', 'Terbio',    158.925,  '#30FFC7', 0.80, 1.10, 'lanthanide',         [3],       'solid', 6, null,'Fósforos verdes en lámparas fluorescentes y pantallas.'],
  [ 66, 'Dy', 'Disprosio', 162.500,  '#1FFFC7', 0.80, 1.22, 'lanthanide',         [3],       'solid', 6, null,'Imanes para vehículos eléctricos y turbinas eólicas de alta potencia.'],
  [ 67, 'Ho', 'Holmio',    164.930,  '#00FF9C', 0.80, 1.23, 'lanthanide',         [3],       'solid', 6, null,'Mayor momento magnético. Láseres médicos Ho:YAG para urología.'],
  [ 68, 'Er', 'Erbio',     167.259,  '#00E675', 0.80, 1.24, 'lanthanide',         [3],       'solid', 6, null,'Amplificadores de fibra óptica (EDFA). Láseres Er:YAG en medicina.'],
  [ 69, 'Tm', 'Tulio',     168.934,  '#00D452', 0.80, 1.25, 'lanthanide',         [3],       'solid', 6, null,'Lantánido más raro y caro. Láseres portátiles y fuente de rayos X.'],
  [ 70, 'Yb', 'Iterbio',   173.054,  '#00BF38', 0.80, 1.10, 'lanthanide',         [2,3],     'solid', 6, null,'Relojes atómicos de la más alta precisión. Láseres de alta potencia.'],
  [ 71, 'Lu', 'Lutecio',   174.967,  '#00AB24', 0.80, 1.27, 'lanthanide',         [3],       'solid', 6, null,'Catalizadores de refinería y detectores PET (medicina nuclear).'],
  // ── Actínidos (Z = 89–103)
  [ 89, 'Ac', 'Actinio',   227.000,  '#70ABFA', 0.80, 1.10, 'actinide',           [3],       'solid', 7, null,'Metal radiactivo que emite luz azulada. Fuente de neutrones.'],
  [ 90, 'Th', 'Torio',     232.038,  '#00BAFF', 0.80, 1.30, 'actinide',           [4],       'solid', 7, null,'Combustible nuclear alternativo al uranio. Muy abundante.'],
  [ 91, 'Pa', 'Protactinio',231.036, '#00A1FF', 0.80, 1.50, 'actinide',           [4,5],     'solid', 7, null,'Actínido radiactivo. Intermediario en datación geológica.'],
  [ 92, 'U',  'Uranio',    238.029,  '#008FFF', 0.80, 1.38, 'actinide',           [4,6],     'solid', 7, null,'Combustible nuclear. U-235 fisiona; U-238 mayoritario en la naturaleza.'],
  [ 93, 'Np', 'Neptunio',  237.000,  '#0080FF', 0.80, 1.36, 'actinide',           [4,5],     'solid', 7, null,'Primer elemento transuránico sintético. Residuo de reactores nucleares.'],
  [ 94, 'Pu', 'Plutonio',  244.000,  '#006BFF', 0.80, 1.28, 'actinide',           [3,4],     'solid', 7, null,'Combustible nuclear y armas. Pu-238 en baterías de sondas espaciales.'],
  [ 95, 'Am', 'Americio',  243.000,  '#545CF2', 0.80, 1.30, 'actinide',           [3],       'solid', 7, null,'Am-241 en detectores de humo domésticos. Elemento de laboratorio.'],
  [ 96, 'Cm', 'Curio',     247.000,  '#785CE3', 0.80, 1.30, 'actinide',           [3],       'solid', 7, null,'Nombrado por Marie y Pierre Curie. Fuente de neutrones alfa.'],
  [ 97, 'Bk', 'Berkelio',  247.000,  '#8A4FE3', 0.80, 1.30, 'actinide',           [3],       'solid', 7, null,'Sintetizado en UC Berkeley. Se produce en microgramos.'],
  [ 98, 'Cf', 'Californio',251.000,  '#A136D4', 0.80, 1.30, 'actinide',           [3],       'solid', 7, null,'Cf-252 emite neutrones espontáneamente. Detectores de explosivos.'],
  [ 99, 'Es', 'Einstenio', 252.000,  '#B31FD4', 0.80, 1.30, 'actinide',           [3],       'solid', 7, null,'Nombrado en honor a Albert Einstein. Solo microgramos disponibles.'],
  [100, 'Fm', 'Fermio',    257.000,  '#B31FBA', 0.80, 1.30, 'actinide',           [3],       'solid', 7, null,'Nombrado por Enrico Fermi. Solo átomos individuales sintetizados.'],
  [101, 'Md', 'Mendelevio',258.000,  '#B30DA6', 0.80, 1.30, 'actinide',           [3],       'solid', 7, null,'Nombrado por Dmitri Mendeléiev, creador de la tabla periódica.'],
  [102, 'No', 'Nobelio',   259.000,  '#BD0D87', 0.80, 1.30, 'actinide',           [2,3],     'solid', 7, null,'Nombrado en honor a Alfred Nobel. Primer átomo doble-dígito de valencia +2.'],
  [103, 'Lr', 'Lawrencio', 262.000,  '#C70066', 0.80, 1.30, 'actinide',           [3],       'solid', 7, null,'Nombrado por Ernest O. Lawrence, inventor del ciclotrón.'],
];

// Construir mapa de elementos
const _elements: ElementData[] = RAW.map(([Z, symbol, name, mass, color, radius, electronegativity, category, valences, state, period, group, description]) => ({
  Z: Z as number,
  symbol: symbol as string,
  name: name as string,
  mass: mass as number,
  color: color as string,
  radius: radius as number,
  electronegativity: electronegativity as number | null,
  valences: valences as number[],
  category: category as ElementCategory,
  state: state as 'solid' | 'liquid' | 'gas' | 'unknown',
  period: period as number,
  group: group as number | null,
  description: description as string,
}));

// Índices para búsqueda rápida
export const ELEMENTS_BY_SYMBOL: Record<string, ElementData> = {};
export const ELEMENTS_BY_Z: Record<number, ElementData> = {};
export const ALL_ELEMENTS: ElementData[] = _elements;

_elements.forEach(el => {
  ELEMENTS_BY_SYMBOL[el.symbol] = el;
  ELEMENTS_BY_Z[el.Z] = el;
});

/** Devuelve el color CPK del elemento (o gris por defecto). */
export function getElementColor(symbol: string): string {
  return ELEMENTS_BY_SYMBOL[symbol]?.color ?? '#999999';
}

/** Devuelve el radio de visualización 3D del elemento. */
export function getElementRadius(symbol: string): number {
  return ELEMENTS_BY_SYMBOL[symbol]?.radius ?? 0.75;
}

/** Lista ordenada por número atómico para la UI. */
export const ELEMENTS_SORTED: ElementData[] = [..._elements].sort((a, b) => a.Z - b.Z);

/** Elementos más comunes para el panel de favoritos */
export const COMMON_ELEMENTS = ['H','C','N','O','S','P','F','Cl','Br','I','Na','K','Ca','Mg','Fe','Cu','Zn','Al','Si','B'];

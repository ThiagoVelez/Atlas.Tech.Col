import { AtomData, BondData, BondType } from '../store/moleculeStore';

// ──────────────────────────────────────────────────────────────────────────────
// BIBLIOTECA DE MOLÉCULAS PRESET
// Posiciones pre-calculadas en coordenadas 3D (distancia enlace ≈ 2.0 u.)
// ──────────────────────────────────────────────────────────────────────────────

export type PresetCategory =
  | 'general'     // Química General / Colegio
  | 'organic'     // Química Orgánica
  | 'inorganic'   // Química Inorgánica
  | 'biochemistry'// Bioquímica
  | 'advanced';   // Avanzado / Fisicoquímica

export interface MoleculePreset {
  id: string;
  name: string;
  formula: string;       // Con subíndices Unicode
  category: PresetCategory;
  description: string;
  difficulty: 'básico' | 'intermedio' | 'avanzado';
  atoms: Omit<AtomData, 'id' | 'velocity'>[];
  bonds: { sourceIdx: number; targetIdx: number; type: BondType }[];
}

// Helper para crear un preset atom sin id/velocity
const a = (type: string, x: number, y: number, z: number): Omit<AtomData, 'id' | 'velocity'> =>
  ({ type, position: [x, y, z] });

// Helper bond
const b = (s: number, t: number, type: BondType = 'single') => ({ sourceIdx: s, targetIdx: t, type });

// ── Constantes geométricas ─────────────────────────────────────────────────
const L = 2.0;           // Longitud de enlace estándar
const cos30 = 0.866;     // cos(30°) = √3/2
const cos60 = 0.5;
const sin60 = 0.866;
// Tetraédrico (109.47°): vértices del tetraedro regular a dist L
const T = L / Math.sqrt(3); // ≈ 1.155
const TEI = T;

export const MOLECULE_PRESETS: MoleculePreset[] = [

  // ══════════════════════════════════════════════════════
  // QUÍMICA GENERAL (COLEGIO)
  // ══════════════════════════════════════════════════════
  {
    id: 'h2',
    name: 'Hidrógeno', formula: 'H₂', category: 'general', difficulty: 'básico',
    description: 'Gas diatómico más ligero del universo. Combustible del futuro.',
    atoms: [a('H',-L/2,0,0), a('H',L/2,0,0)],
    bonds: [b(0,1,'single')],
  },
  {
    id: 'o2',
    name: 'Oxígeno', formula: 'O₂', category: 'general', difficulty: 'básico',
    description: 'Esencial para la respiración. Enlace doble O=O.',
    atoms: [a('O',-L/2,0,0), a('O',L/2,0,0)],
    bonds: [b(0,1,'double')],
  },
  {
    id: 'n2',
    name: 'Nitrógeno', formula: 'N₂', category: 'general', difficulty: 'básico',
    description: '78% de la atmósfera. Triple enlace N≡N muy estable.',
    atoms: [a('N',-L/2,0,0), a('N',L/2,0,0)],
    bonds: [b(0,1,'triple')],
  },
  {
    id: 'h2o',
    name: 'Agua', formula: 'H₂O', category: 'general', difficulty: 'básico',
    description: 'La molécula de la vida. Geometría angular (104.5°). Polar.',
    atoms: [a('O',0,0,0), a('H',1.22,1.58,0), a('H',-1.22,1.58,0)],
    bonds: [b(0,1), b(0,2)],
  },
  {
    id: 'co2',
    name: 'Dióxido de carbono', formula: 'CO₂', category: 'general', difficulty: 'básico',
    description: 'Gas de efecto invernadero. Geometría lineal. Apolar.',
    atoms: [a('C',0,0,0), a('O',L,0,0), a('O',-L,0,0)],
    bonds: [b(0,1,'double'), b(0,2,'double')],
  },
  {
    id: 'hcl',
    name: 'Ácido clorhídrico', formula: 'HCl', category: 'general', difficulty: 'básico',
    description: 'Gas ácido muy soluble en agua. Ácido fuerte (HCl disuelto).',
    atoms: [a('H',-L/2,0,0), a('Cl',L/2,0,0)],
    bonds: [b(0,1)],
  },
  {
    id: 'nh3',
    name: 'Amoníaco', formula: 'NH₃', category: 'general', difficulty: 'básico',
    description: 'Base nitrogenada. Geometría piramidal trigonal (107°).',
    atoms: [
      a('N',0,0.4,0),
      a('H', 1.87, -0.6, 0),
      a('H',-0.93,-0.6, 1.62),
      a('H',-0.93,-0.6,-1.62),
    ],
    bonds: [b(0,1), b(0,2), b(0,3)],
  },
  {
    id: 'h2o2',
    name: 'Peróxido de hidrógeno', formula: 'H₂O₂', category: 'general', difficulty: 'básico',
    description: 'Antiséptico oxidante. Enlace O-O peroxídico.',
    atoms: [a('H',-2,0.8,0), a('O',-L/2,0,0), a('O',L/2,0,0), a('H',2,0.8,0)],
    bonds: [b(0,1), b(1,2), b(2,3)],
  },
  {
    id: 'so2',
    name: 'Dióxido de azufre', formula: 'SO₂', category: 'general', difficulty: 'intermedio',
    description: 'Gas contaminante. Geometría angular. Causa lluvia ácida.',
    atoms: [a('S',0,0,0), a('O',1.6, 1.2,0), a('O',-1.6,1.2,0)],
    bonds: [b(0,1,'double'), b(0,2,'single')],
  },
  {
    id: 'so3',
    name: 'Trióxido de azufre', formula: 'SO₃', category: 'general', difficulty: 'intermedio',
    description: 'Ácido sulfúrico anhidro. Geometría trigonal plana.',
    atoms: [a('S',0,0,0), a('O',L,0,0), a('O',-cos60*L, sin60*L,0), a('O',-cos60*L,-sin60*L,0)],
    bonds: [b(0,1,'double'), b(0,2,'double'), b(0,3,'double')],
  },

  // ══════════════════════════════════════════════════════
  // QUÍMICA ORGÁNICA
  // ══════════════════════════════════════════════════════
  {
    id: 'ch4',
    name: 'Metano', formula: 'CH₄', category: 'organic', difficulty: 'básico',
    description: 'Primer alcano. Gas natural. Geometría tetraédrica perfecta (109.5°).',
    atoms: [
      a('C',0,0,0),
      a('H', TEI, TEI, TEI),
      a('H', TEI,-TEI,-TEI),
      a('H',-TEI, TEI,-TEI),
      a('H',-TEI,-TEI, TEI),
    ],
    bonds: [b(0,1), b(0,2), b(0,3), b(0,4)],
  },
  {
    id: 'c2h6',
    name: 'Etano', formula: 'C₂H₆', category: 'organic', difficulty: 'básico',
    description: 'Segundo alcano. Componente del gas natural licuado.',
    atoms: [
      a('C',-L/2,0,0), a('C',L/2,0,0),
      a('H',-L/2-TEI, TEI, TEI), a('H',-L/2-TEI,-TEI,-TEI), a('H',-L/2-TEI, TEI,-TEI),
      a('H', L/2+TEI, TEI,-TEI), a('H', L/2+TEI,-TEI, TEI), a('H', L/2+TEI,-TEI,-TEI),
    ],
    bonds: [b(0,1), b(0,2), b(0,3), b(0,4), b(1,5), b(1,6), b(1,7)],
  },
  {
    id: 'c2h4',
    name: 'Etileno', formula: 'C₂H₄', category: 'organic', difficulty: 'básico',
    description: 'Alqueno. Hormona vegetal. Doble enlace C=C.',
    atoms: [
      a('C',-L/2,0,0), a('C',L/2,0,0),
      a('H',-L/2-cos60*L, sin60*L,0), a('H',-L/2-cos60*L,-sin60*L,0),
      a('H', L/2+cos60*L, sin60*L,0), a('H', L/2+cos60*L,-sin60*L,0),
    ],
    bonds: [b(0,1,'double'), b(0,2), b(0,3), b(1,4), b(1,5)],
  },
  {
    id: 'c2h2',
    name: 'Acetileno', formula: 'C₂H₂', category: 'organic', difficulty: 'básico',
    description: 'Alquino lineal. Soldadura oxiacetilénica. Triple enlace C≡C.',
    atoms: [a('H',-2*L,0,0), a('C',-L/2,0,0), a('C',L/2,0,0), a('H',2*L,0,0)],
    bonds: [b(0,1), b(1,2,'triple'), b(2,3)],
  },
  {
    id: 'c3h8',
    name: 'Propano', formula: 'C₃H₈', category: 'organic', difficulty: 'básico',
    description: 'Tercer alcano. Gas de bombonas domésticas.',
    atoms: [
      a('C',-2,0,0), a('C',0,0,0), a('C',2,0,0),
      a('H',-3,1,0), a('H',-3,-1,0), a('H',-2,0,1.5),
      a('H',0,0,1.5), a('H',0,0,-1.5),
      a('H',3,1,0), a('H',3,-1,0), a('H',2,0,1.5),
    ],
    bonds: [b(0,1), b(1,2), b(0,3), b(0,4), b(0,5), b(1,6), b(1,7), b(2,8), b(2,9), b(2,10)],
  },
  {
    id: 'benzene',
    name: 'Benceno', formula: 'C₆H₆', category: 'organic', difficulty: 'intermedio',
    description: 'Hidrocarburo aromático. Anillo hexagonal plano. Base de la química orgánica.',
    atoms: [
      a('C', 2,0,0), a('C', 1,1.73,0), a('C',-1,1.73,0),
      a('C',-2,0,0), a('C',-1,-1.73,0),a('C', 1,-1.73,0),
      a('H', 3.5,0,0), a('H',1.75,3.03,0), a('H',-1.75,3.03,0),
      a('H',-3.5,0,0),a('H',-1.75,-3.03,0),a('H',1.75,-3.03,0),
    ],
    bonds: [
      b(0,1,'aromatic'), b(1,2,'aromatic'), b(2,3,'aromatic'),
      b(3,4,'aromatic'), b(4,5,'aromatic'), b(5,0,'aromatic'),
      b(0,6), b(1,7), b(2,8), b(3,9), b(4,10), b(5,11),
    ],
  },
  {
    id: 'methanol',
    name: 'Metanol', formula: 'CH₃OH', category: 'organic', difficulty: 'básico',
    description: 'Alcohol metílico. Tóxico para humanos. Combustible de celdas de combustible.',
    atoms: [
      a('C',0,0,0),
      a('O',L,0,0),
      a('H', L+1, 1.2, 0),
      a('H',-1, 1.2, 0.8),
      a('H',-1, 1.2,-0.8),
      a('H',-1,-1.2, 0),
    ],
    bonds: [b(0,1), b(1,2), b(0,3), b(0,4), b(0,5)],
  },
  {
    id: 'ethanol',
    name: 'Etanol', formula: 'C₂H₅OH', category: 'organic', difficulty: 'básico',
    description: 'Alcohol etílico. Bebidas alcohólicas, combustible, antiséptico.',
    atoms: [
      a('C',-1,0,0), a('C',1,0,0),
      a('O',2,1,0),
      a('H',2.8,1,0),
      a('H',-1,1.2, 0.8), a('H',-1,1.2,-0.8), a('H',-1,-1.2,0),
      a('H', 1,1.2, 0.8), a('H', 1,1.2,-0.8),
    ],
    bonds: [b(0,1), b(1,2), b(2,3), b(0,4), b(0,5), b(0,6), b(1,7), b(1,8)],
  },
  {
    id: 'formaldehyde',
    name: 'Formaldehído', formula: 'CH₂O', category: 'organic', difficulty: 'básico',
    description: 'Aldehído más simple. Conservante y desinfectante. Cancerígeno.',
    atoms: [a('C',0,0,0), a('O',0,L,0), a('H',-1.4,-0.6,0), a('H',1.4,-0.6,0)],
    bonds: [b(0,1,'double'), b(0,2), b(0,3)],
  },
  {
    id: 'acetic_acid',
    name: 'Ácido acético', formula: 'CH₃COOH', category: 'organic', difficulty: 'intermedio',
    description: 'El ácido del vinagre. Disolvente y materia prima industrial.',
    atoms: [
      a('C',-1.5,0,0), a('C',0.5,0,0),
      a('O',1.5,1.2,0), a('O',1.5,-1.2,0),
      a('H',2.2,-1.2,0),
      a('H',-1.5,1.2, 0.8), a('H',-1.5,1.2,-0.8), a('H',-1.5,-1.2,0),
    ],
    bonds: [b(0,1), b(1,2,'double'), b(1,3), b(3,4), b(0,5), b(0,6), b(0,7)],
  },
  {
    id: 'acetone',
    name: 'Acetona', formula: 'C₃H₆O', category: 'organic', difficulty: 'intermedio',
    description: 'Disolvente universal. Quitaesmaltes y pinturas. Volátil.',
    atoms: [
      a('C',-2,0,0), a('C',0,0,0), a('C',2,0,0),
      a('O',0,L,0),
      a('H',-2,1.2,0.8), a('H',-2,1.2,-0.8), a('H',-2,-1.2,0),
      a('H', 2,1.2,0.8), a('H', 2,1.2,-0.8), a('H', 2,-1.2,0),
    ],
    bonds: [b(0,1), b(1,2), b(1,3,'double'), b(0,4), b(0,5), b(0,6), b(2,7), b(2,8), b(2,9)],
  },
  {
    id: 'toluene',
    name: 'Tolueno', formula: 'C₇H₈', category: 'organic', difficulty: 'intermedio',
    description: 'Benceno con un grupo metilo. Disolvente industrial aromático.',
    atoms: [
      a('C', 2,0,0), a('C', 1,1.73,0), a('C',-1,1.73,0),
      a('C',-2,0,0), a('C',-1,-1.73,0),a('C', 1,-1.73,0),
      a('C', 3.8,0,0),
      a('H',1.75,3.03,0), a('H',-1.75,3.03,0),
      a('H',-3.5,0,0),a('H',-1.75,-3.03,0),a('H',1.75,-3.03,0),
      a('H',4.4, 1.2,0), a('H',4.4,-1.2,0), a('H',4.4, 0, 1.2),
    ],
    bonds: [
      b(0,1,'aromatic'), b(1,2,'aromatic'), b(2,3,'aromatic'),
      b(3,4,'aromatic'), b(4,5,'aromatic'), b(5,0,'aromatic'),
      b(0,6),
      b(1,7), b(2,8), b(3,9), b(4,10), b(5,11),
      b(6,12), b(6,13), b(6,14),
    ],
  },

  // ══════════════════════════════════════════════════════
  // QUÍMICA INORGÁNICA
  // ══════════════════════════════════════════════════════
  {
    id: 'bf3',
    name: 'Trifluoruro de boro', formula: 'BF₃', category: 'inorganic', difficulty: 'intermedio',
    description: 'Ácido de Lewis. Geometría trigonal plana. Molécula electrónicamente deficiente.',
    atoms: [
      a('B',0,0,0),
      a('F', L, 0,0),
      a('F',-cos60*L, sin60*L,0),
      a('F',-cos60*L,-sin60*L,0),
    ],
    bonds: [b(0,1), b(0,2), b(0,3)],
  },
  {
    id: 'h2s',
    name: 'Sulfuro de hidrógeno', formula: 'H₂S', category: 'inorganic', difficulty: 'básico',
    description: 'Gas tóxico con olor a huevo podrido. Geometría angular similar al agua.',
    atoms: [a('S',0,0,0), a('H',1.4,1.4,0), a('H',-1.4,1.4,0)],
    bonds: [b(0,1), b(0,2)],
  },
  {
    id: 'pcl3',
    name: 'Tricloruro de fósforo', formula: 'PCl₃', category: 'inorganic', difficulty: 'intermedio',
    description: 'Piramidal trigonal. Reactivo en síntesis orgánica.',
    atoms: [
      a('P',0,0.4,0),
      a('Cl', 1.87,-0.6, 0),
      a('Cl',-0.93,-0.6, 1.62),
      a('Cl',-0.93,-0.6,-1.62),
    ],
    bonds: [b(0,1), b(0,2), b(0,3)],
  },
  {
    id: 'sf6',
    name: 'Hexafluoruro de azufre', formula: 'SF₆', category: 'inorganic', difficulty: 'avanzado',
    description: 'Geometría octaédrica perfecta. Gas aislante en alta tensión.',
    atoms: [
      a('S',0,0,0),
      a('F', L,0,0), a('F',-L,0,0),
      a('F',0, L,0), a('F',0,-L,0),
      a('F',0,0, L), a('F',0,0,-L),
    ],
    bonds: [b(0,1), b(0,2), b(0,3), b(0,4), b(0,5), b(0,6)],
  },
  {
    id: 'pcl5',
    name: 'Pentacloruro de fósforo', formula: 'PCl₅', category: 'inorganic', difficulty: 'avanzado',
    description: 'Bipirámide trigonal. Valence-shell expansion del fósforo.',
    atoms: [
      a('P',0,0,0),
      a('Cl', 0, L, 0), a('Cl', 0,-L, 0),
      a('Cl', L, 0, 0),
      a('Cl',-cos60*L, 0, sin60*L),
      a('Cl',-cos60*L, 0,-sin60*L),
    ],
    bonds: [b(0,1), b(0,2), b(0,3), b(0,4), b(0,5)],
  },
  {
    id: 'nacl',
    name: 'Cloruro de sodio', formula: 'NaCl', category: 'inorganic', difficulty: 'básico',
    description: 'Sal de mesa. Enlace iónico clásico. Sólido cristalino.',
    atoms: [a('Na',-L/2,0,0), a('Cl',L/2,0,0)],
    bonds: [b(0,1,'ionic')],
  },
  {
    id: 'co',
    name: 'Monóxido de carbono', formula: 'CO', category: 'inorganic', difficulty: 'básico',
    description: 'Gas tóxico inodoro. Triple enlace coordinado. Intoxicaciones fatales.',
    atoms: [a('C',-L/2,0,0), a('O',L/2,0,0)],
    bonds: [b(0,1,'coordinate')],
  },
  {
    id: 'no2',
    name: 'Dióxido de nitrógeno', formula: 'NO₂', category: 'inorganic', difficulty: 'intermedio',
    description: 'Gas marrón rojizo contaminante. Geometría angular. Radical libre.',
    atoms: [a('N',0,0,0), a('O',1.6,1.2,0), a('O',-1.6,1.2,0)],
    bonds: [b(0,1,'double'), b(0,2,'single')],
  },
  {
    id: 'n2o',
    name: 'Óxido nitroso', formula: 'N₂O', category: 'inorganic', difficulty: 'intermedio',
    description: 'Gas de la risa. Anestésico. Geometría lineal. N=N=O.',
    atoms: [a('N',-L,0,0), a('N',0,0,0), a('O',L,0,0)],
    bonds: [b(0,1,'double'), b(1,2,'double')],
  },
  {
    id: 'xef4',
    name: 'Tetrafluoruro de xenón', formula: 'XeF₄', category: 'advanced', difficulty: 'avanzado',
    description: 'Cuadrado plano. Gas noble con compuestos reales. VSEPR: 6 pares electrónicos.',
    atoms: [
      a('Xe',0,0,0),
      a('F', L,0,0), a('F',-L,0,0),
      a('F',0, L,0), a('F',0,-L,0),
    ],
    bonds: [b(0,1), b(0,2), b(0,3), b(0,4)],
  },

  // ══════════════════════════════════════════════════════
  // BIOQUÍMICA
  // ══════════════════════════════════════════════════════
  {
    id: 'glycine',
    name: 'Glicina', formula: 'C₂H₅NO₂', category: 'biochemistry', difficulty: 'intermedio',
    description: 'Aminoácido más simple. Base de las proteínas. Sin cadena lateral.',
    atoms: [
      a('N',-3,0,0),
      a('C',-1,0,0),
      a('C', 1,0,0),
      a('O', 2, 1.2,0),
      a('O', 2,-1.2,0),
      a('H',-3, 1.2, 0.8), a('H',-3, 1.2,-0.8), a('H',-3,-1.2,0),
      a('H',-1, 0,1.5), a('H',-1, 0,-1.5),
    ],
    bonds: [b(0,1), b(1,2), b(2,3,'double'), b(2,4), b(0,5), b(0,6), b(0,7), b(1,8), b(1,9)],
  },
  {
    id: 'adenine',
    name: 'Adenina', formula: 'C₅H₅N₅', category: 'biochemistry', difficulty: 'avanzado',
    description: 'Base nitrogenada del ADN y ARN. Purina. Complementaria a la timina.',
    atoms: [
      // Anillo pirimidínico (6 miembros) + imidazólico (5 miembros) fusionados
      a('N', 0, 0,0),     // N1
      a('C', L, 0,0),     // C2
      a('N', 1.5*L, 1.3,0), // N3
      a('C', L, 2.6,0),  // C4
      a('C', 0, 2.6,0),  // C5
      a('C',-0.5, 1.3,0),// C6
      a('N', L, 3.8,0),  // N7
      a('C', 0, 4.3,0),  // C8
      a('N',-0.7,3.4,0), // N9
      a('N',-1.6,1.3,0), // N6 (amino)
      a('H', L*1.8, 0,0),// H2
      a('H', 0, 5.3,0),  // H8
      a('H',-2.4,1.9,0), a('H',-2.4,0.7,0), // NH2
    ],
    bonds: [
      b(0,1,'aromatic'), b(1,2,'aromatic'), b(2,3,'aromatic'), b(3,4,'aromatic'),
      b(4,5,'aromatic'), b(5,0,'aromatic'),
      b(4,6,'aromatic'), b(6,7,'aromatic'), b(7,8,'aromatic'), b(8,3,'aromatic'),
      b(5,9), b(9,12), b(9,13),
      b(1,10), b(7,11),
    ],
  },
  {
    id: 'glucose',
    name: 'Glucosa (lineal)', formula: 'C₆H₁₂O₆', category: 'biochemistry', difficulty: 'avanzado',
    description: 'Fuente principal de energía celular. Monosacárido aldehídico.',
    atoms: [
      a('C',0,5,0),  // C1
      a('O',0,6.2,0), // O del aldehído
      a('C',0,3.5,0), // C2
      a('O',1.5,3.5,0),
      a('C',0,2,0),   // C3
      a('O',1.5,2,0),
      a('C',0,0.5,0), // C4
      a('O',1.5,0.5,0),
      a('C',0,-1,0),  // C5
      a('O',1.5,-1,0),
      a('C',0,-2.5,0),// C6
      a('O',0,-3.7,0),
      // H's simplificados
      a('H',-1.2,5,0), a('H',-1.2,3.5,0), a('H',-1.2,2,0),
      a('H',-1.2,0.5,0),a('H',-1.2,-1,0),
      a('H',-1.2,-2.5,0), a('H', 1.2,-2.5,0),
      a('H',2.2,3.5,0),a('H',2.2,2,0),a('H',2.2,0.5,0),a('H',2.2,-1,0),a('H',1.2,-3.7,0),
    ],
    bonds: [
      b(0,1,'double'), b(0,2), b(2,3), b(2,4), b(4,5), b(4,6), b(6,7), b(6,8),
      b(8,9), b(8,10), b(10,11),
      b(0,12), b(2,13), b(4,14), b(6,15), b(8,16), b(10,17), b(10,18),
      b(3,19), b(5,20), b(7,21), b(9,22), b(11,23),
    ],
  },

  // ══════════════════════════════════════════════════════
  // AVANZADO / FISICOQUÍMICA
  // ══════════════════════════════════════════════════════
  {
    id: 'h2so4',
    name: 'Ácido sulfúrico', formula: 'H₂SO₄', category: 'advanced', difficulty: 'intermedio',
    description: 'Ácido fuerte dibásico. Industria química más producida del mundo.',
    atoms: [
      a('S',0,0,0),
      a('O', L,0,0), a('O',-L,0,0),
      a('O',0, L,0), a('O',0,-L,0),
      a('H',L+1,0.8,0), a('H',-L-1,0.8,0),
    ],
    bonds: [b(0,1,'double'), b(0,2,'double'), b(0,3), b(0,4), b(3,5), b(4,6)],
  },
  {
    id: 'hno3',
    name: 'Ácido nítrico', formula: 'HNO₃', category: 'advanced', difficulty: 'intermedio',
    description: 'Ácido oxidante fuerte. Producción de fertilizantes y explosivos.',
    atoms: [
      a('N',0,0,0),
      a('O', L,0,0), a('O',-cos60*L, sin60*L,0), a('O',-cos60*L,-sin60*L,0),
      a('H',-L-0.8,-sin60*L,0),
    ],
    bonds: [b(0,1,'double'), b(0,2), b(0,3), b(3,4)],
  },
  {
    id: 'h3po4',
    name: 'Ácido fosfórico', formula: 'H₃PO₄', category: 'advanced', difficulty: 'intermedio',
    description: 'Ácido triprotónico. Fertilizantes, bebidas cola, tratamientos dentales.',
    atoms: [
      a('P',0,0,0),
      a('O', L,0,0), a('O',-cos60*L, sin60*L,0), a('O',-cos60*L,-sin60*L,0),
      a('O',0, 0, L),
      a('H',L+0.8,0.8,0), a('H',-L-0.5, sin60*L+0.8,0), a('H',-L-0.5,-sin60*L-0.8,0),
    ],
    bonds: [b(0,1,'double'), b(0,2), b(0,3), b(0,4), b(2,5), b(3,6), b(1,7)],
  },
];

// Índice por id para búsqueda rápida
export const PRESETS_BY_ID: Record<string, MoleculePreset> = {};
MOLECULE_PRESETS.forEach(p => { PRESETS_BY_ID[p.id] = p; });

// Categorías con metadatos
export const PRESET_CATEGORIES: { id: PresetCategory; label: string; emoji: string; color: string }[] = [
  { id: 'general',     label: 'Química General', emoji: '⚗️',  color: 'blue'   },
  { id: 'organic',     label: 'Orgánica',        emoji: '🌿',  color: 'green'  },
  { id: 'inorganic',   label: 'Inorgánica',      emoji: '🔩',  color: 'slate'  },
  { id: 'biochemistry',label: 'Bioquímica',      emoji: '🧬',  color: 'purple' },
  { id: 'advanced',    label: 'Avanzado',         emoji: '🎓',  color: 'amber'  },
];

/** Convierte un preset a átomos/bonds con IDs reales para el store */
export function instantiatePreset(preset: MoleculePreset): { atoms: AtomData[]; bonds: BondData[] } {
  const idMap: string[] = preset.atoms.map(() => Math.random().toString(36).substring(2, 9));
  const atoms: AtomData[] = preset.atoms.map((raw, i) => ({
    id: idMap[i],
    type: raw.type,
    position: [...raw.position] as [number, number, number],
    velocity: [0, 0, 0],
  }));
  const bonds: BondData[] = preset.bonds.map(raw => ({
    id: Math.random().toString(36).substring(2, 9),
    source: idMap[raw.sourceIdx],
    target: idMap[raw.targetIdx],
    type: raw.type,
  }));
  return { atoms, bonds };
}

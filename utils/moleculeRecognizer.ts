import { AtomData } from '../store/moleculeStore';

export interface MoleculeInfo {
  name: string;
  formula: string;
  description: string;
  category: string;
  cardBg: string;
  cardBorder: string;
  badgeColor: string;
  textColor: string;
}

const MOLECULE_DB: Record<string, MoleculeInfo> = {
  'H2':     { name:'Hidrógeno molecular',    formula:'H₂', description:'El gas más ligero del universo. Combustible del futuro.', category:'Gas diatómico',      cardBg:'bg-sky-50',     cardBorder:'border-sky-200',    badgeColor:'#0ea5e9', textColor:'text-sky-700' },
  'O2':     { name:'Oxígeno molecular',       formula:'O₂', description:'Esencial para la respiración. Enlace doble O=O.',         category:'Gas diatómico',      cardBg:'bg-red-50',     cardBorder:'border-red-200',    badgeColor:'#ef4444', textColor:'text-red-700' },
  'N2':     { name:'Nitrógeno molecular',     formula:'N₂', description:'78% de la atmósfera. Triple enlace N≡N muy estable.',    category:'Gas diatómico',      cardBg:'bg-indigo-50',  cardBorder:'border-indigo-200', badgeColor:'#6366f1', textColor:'text-indigo-700' },
  'H2O1':   { name:'Agua',                   formula:'H₂O', description:'La molécula de la vida. Geometría angular (104.5°). Polar.', category:'Compuesto inorgánico',cardBg:'bg-blue-50',    cardBorder:'border-blue-300',   badgeColor:'#3b82f6', textColor:'text-blue-700' },
  'H2O2':   { name:'Peróxido de hidrógeno',  formula:'H₂O₂', description:'Antiséptico oxidante. Enlace O-O peroxídico.',            category:'Compuesto inorgánico',cardBg:'bg-cyan-50',    cardBorder:'border-cyan-200',   badgeColor:'#06b6d4', textColor:'text-cyan-700' },
  'C1O1':   { name:'Monóxido de carbono',    formula:'CO', description:'Gas tóxico inodoro. Se forma en combustiones incompletas.', category:'Óxido de carbono',  cardBg:'bg-gray-50',    cardBorder:'border-gray-300',   badgeColor:'#6b7280', textColor:'text-gray-700' },
  'C1O2':   { name:'Dióxido de carbono',     formula:'CO₂', description:'Principal gas de efecto invernadero. Usado en la fotosíntesis.', category:'Óxido de carbono', cardBg:'bg-slate-50',   cardBorder:'border-slate-300',  badgeColor:'#64748b', textColor:'text-slate-700' },
  'N1O1':   { name:'Óxido nítrico',          formula:'NO', description:'Molécula señalizadora en el cuerpo. Regula la presión arterial.', category:'Óxido de nitrógeno',cardBg:'bg-yellow-50',  cardBorder:'border-yellow-200', badgeColor:'#eab308', textColor:'text-yellow-700' },
  'N1O2':   { name:'Dióxido de nitrógeno',   formula:'NO₂', description:'Gas contaminante marrón rojizo. Produce lluvia ácida.',    category:'Óxido de nitrógeno',cardBg:'bg-amber-50',   cardBorder:'border-amber-200',  badgeColor:'#f59e0b', textColor:'text-amber-700' },
  'N2O1':   { name:'Óxido nitroso',          formula:'N₂O', description:'Gas de la risa. Anestésico y propulsor aerosol.',          category:'Óxido de nitrógeno',cardBg:'bg-pink-50',    cardBorder:'border-pink-200',   badgeColor:'#ec4899', textColor:'text-pink-700' },
  'H3N1':   { name:'Amoníaco',               formula:'NH₃', description:'Base fuerte con olor penetrante. Clave en fertilizantes.', category:'Compuesto nitrogenado',cardBg:'bg-purple-50', cardBorder:'border-purple-200', badgeColor:'#a855f7', textColor:'text-purple-700' },
  'H4N2':   { name:'Hidrazina',              formula:'N₂H₄', description:'Combustible de cohetes. Muy reactiva.',                    category:'Compuesto nitrogenado',cardBg:'bg-violet-50', cardBorder:'border-violet-200', badgeColor:'#7c3aed', textColor:'text-violet-700' },
  'H1C1N1': { name:'Cianuro de hidrógeno',   formula:'HCN', description:'Ácido cianhídrico. Extremadamente tóxico. Olor a almendras.', category:'Cianuro',           cardBg:'bg-red-50',     cardBorder:'border-red-400',    badgeColor:'#dc2626', textColor:'text-red-700' },
  'C1H4':   { name:'Metano',                 formula:'CH₄', description:'Gas natural. Primer alcano. Geometría tetraédrica (109.5°).', category:'Alcano',             cardBg:'bg-orange-50',  cardBorder:'border-orange-200', badgeColor:'#f97316', textColor:'text-orange-700' },
  'C2H6':   { name:'Etano',                  formula:'C₂H₆', description:'Segundo alcano. Componente del gas natural licuado.',      category:'Alcano',             cardBg:'bg-orange-50',  cardBorder:'border-orange-300', badgeColor:'#ea580c', textColor:'text-orange-700' },
  'C3H8':   { name:'Propano',                formula:'C₃H₈', description:'Gas de bombonas domésticas. Tercer alcano.',               category:'Alcano',             cardBg:'bg-amber-50',   cardBorder:'border-amber-300',  badgeColor:'#d97706', textColor:'text-amber-700' },
  'C4H10':  { name:'Butano',                 formula:'C₄H₁₀', description:'Gas de encendedores. Cuarto alcano.',                      category:'Alcano',             cardBg:'bg-amber-50',   cardBorder:'border-amber-400',  badgeColor:'#b45309', textColor:'text-amber-800' },
  'C2H2':   { name:'Acetileno',              formula:'C₂H₂', description:'Soldadura oxiacetilénica. Triple enlace C≡C.',             category:'Alquino',            cardBg:'bg-yellow-50',  cardBorder:'border-yellow-300', badgeColor:'#ca8a04', textColor:'text-yellow-800' },
  'C2H4':   { name:'Etileno',                formula:'C₂H₄', description:'Hormona vegetal que madura los frutos. Doble enlace C=C.', category:'Alqueno',            cardBg:'bg-lime-50',    cardBorder:'border-lime-300',   badgeColor:'#65a30d', textColor:'text-lime-800' },
  'C6H6':   { name:'Benceno',                formula:'C₆H₆',  description:'Hidrocarburo aromático. Anillo hexagonal deslocalizado.',   category:'Aromático',          cardBg:'bg-violet-50',  cardBorder:'border-violet-300', badgeColor:'#7c3aed', textColor:'text-violet-800' },
  'C7H8':   { name:'Tolueno',                formula:'C₇H₈', description:'Benceno con metilo. Disolvente industrial aromático.',      category:'Aromático',          cardBg:'bg-purple-50',  cardBorder:'border-purple-300', badgeColor:'#9333ea', textColor:'text-purple-800' },
  'C1H2O1': { name:'Formaldehído',           formula:'CH₂O', description:'Aldehído más simple. Conservante. Cancerígeno.',            category:'Aldehído',           cardBg:'bg-green-50',   cardBorder:'border-green-200',  badgeColor:'#16a34a', textColor:'text-green-700' },
  'C1H4O1': { name:'Metanol',                formula:'CH₃OH', description:'Alcohol metílico. Tóxico para humanos.',                   category:'Alcohol',            cardBg:'bg-red-50',     cardBorder:'border-red-200',    badgeColor:'#dc2626', textColor:'text-red-700' },
  'C2H6O1': { name:'Etanol',                 formula:'C₂H₅OH', description:'Alcohol etílico. Bebidas, combustible, antiséptico.',       category:'Alcohol',            cardBg:'bg-amber-50',   cardBorder:'border-amber-200',  badgeColor:'#d97706', textColor:'text-amber-700' },
  'C2H4O1': { name:'Acetaldehído',           formula:'C₂H₄O', description:'Intermediario en fermentación alcohólica.',                category:'Aldehído',           cardBg:'bg-teal-50',    cardBorder:'border-teal-200',   badgeColor:'#0d9488', textColor:'text-teal-700' },
  'C2H4O2': { name:'Ácido acético',          formula:'CH₃COOH', description:'El ácido del vinagre. Disolvente industrial.',              category:'Ácido carboxílico',  cardBg:'bg-lime-50',    cardBorder:'border-lime-200',   badgeColor:'#65a30d', textColor:'text-lime-700' },
  'C3H6O1': { name:'Acetona',                formula:'C₃H₆O', description:'Disolvente universal. Quitaesmaltes. Muy volátil.',         category:'Cetona',             cardBg:'bg-fuchsia-50', cardBorder:'border-fuchsia-200',badgeColor:'#a21caf', textColor:'text-fuchsia-700' },
  'C2H5N1': { name:'Metilamina',             formula:'CH₃NH₂', description:'Olor a pescado. Síntesis de fármacos y pesticidas.',        category:'Amina',              cardBg:'bg-blue-50',    cardBorder:'border-blue-200',   badgeColor:'#2563eb', textColor:'text-blue-700' },
  'H1Cl1':  { name:'Ácido clorhídrico',      formula:'HCl', description:'Ácido fuerte. Gas muy soluble. Presente en el estómago.',   category:'Ácido halogenado',   cardBg:'bg-green-50',   cardBorder:'border-green-300',  badgeColor:'#15803d', textColor:'text-green-700' },
  'H2S1':   { name:'Sulfuro de hidrógeno',   formula:'H₂S', description:'Gas tóxico con olor a huevo podrido. Geometría angular.',   category:'Compuesto de azufre',cardBg:'bg-yellow-50',  cardBorder:'border-yellow-200', badgeColor:'#ca8a04', textColor:'text-yellow-700' },
  'Na1Cl1': { name:'Cloruro de sodio',       formula:'NaCl', description:'Sal de mesa. Enlace iónico clásico. Sólido cristalino.',    category:'Sal iónica',         cardBg:'bg-slate-50',   cardBorder:'border-slate-200',  badgeColor:'#475569', textColor:'text-slate-700' },
  'H2S1O4': { name:'Ácido sulfúrico',        formula:'H₂SO₄', description:'Ácido más producido industrialmente. Muy corrosivo.',       category:'Ácido oxácido',      cardBg:'bg-red-50',     cardBorder:'border-red-300',    badgeColor:'#b91c1c', textColor:'text-red-700' },
  'H1N1O3': { name:'Ácido nítrico',          formula:'HNO₃', description:'Ácido oxidante fuerte. Fertilizantes y explosivos.',        category:'Ácido oxácido',      cardBg:'bg-orange-50',  cardBorder:'border-orange-300', badgeColor:'#c2410c', textColor:'text-orange-700' },
  'H3O4P1': { name:'Ácido fosfórico',        formula:'H₃PO₄', description:'Ácido triprotónico. Fertilizantes, bebidas cola, odontología.', category:'Ácido oxácido',  cardBg:'bg-sky-50',     cardBorder:'border-sky-200',    badgeColor:'#0284c7', textColor:'text-sky-700' },
  'C2H5N1O2':{ name:'Glicina',              formula:'C₂H₅NO₂', description:'Aminoácido más simple. Unidad base de las proteínas.',      category:'Aminoácido',         cardBg:'bg-purple-50',  cardBorder:'border-purple-200', badgeColor:'#9333ea', textColor:'text-purple-700' },
  'C6H12O6':{ name:'Glucosa',               formula:'C₆H₁₂O₆', description:'Fuente de energía celular. Monosacárido. Fermenta en etanol.', category:'Carbohidrato',      cardBg:'bg-amber-50',   cardBorder:'border-amber-200',  badgeColor:'#d97706', textColor:'text-amber-700' },
  'B1F3':   { name:'Trifluoruro de boro',   formula:'BF₃', description:'Ácido de Lewis. Geometría trigonal plana. Sin par libre.',   category:'Compuesto de boro',  cardBg:'bg-green-50',   cardBorder:'border-green-200',  badgeColor:'#16a34a', textColor:'text-green-700' },
  'Cl1P1':  { name:'Tricloruro de fósforo', formula:'PCl₃', description:'Piramidal trigonal. Reactivo en síntesis orgánica.',         category:'Haluro de fósforo',  cardBg:'bg-orange-50',  cardBorder:'border-orange-200', badgeColor:'#ea580c', textColor:'text-orange-700' },
  'F6S1':   { name:'Hexafluoruro de azufre',formula:'SF₆', description:'Geometría octaédrica perfecta. Aislante en alta tensión.',   category:'Hexafluoruro',       cardBg:'bg-yellow-50',  cardBorder:'border-yellow-300', badgeColor:'#ca8a04', textColor:'text-yellow-800' },
  'Cl5P1':  { name:'Pentacloruro de fósforo',formula:'PCl₅', description:'Bipirámide trigonal. Expansión de capa de valencia.',        category:'Haluro de fósforo',  cardBg:'bg-orange-50',  cardBorder:'border-orange-300', badgeColor:'#c2410c', textColor:'text-orange-700' },
};

/** Genera la clave de fórmula (sistema Hill: C, H, luego resto alfabético). */
export function getMoleculeKey(atoms: AtomData[]): string {
  const counts: Record<string, number> = {};
  for (const atom of atoms) {
    counts[atom.type] = (counts[atom.type] ?? 0) + 1;
  }
  const order = [
    'C', 'H',
    ...Object.keys(counts).filter(el => el !== 'C' && el !== 'H').sort()
  ];
  return order
    .filter(el => counts[el] > 0)
    .map(el => `${el}${counts[el]}`)
    .join('');
}

/** Genera fórmula legible con subíndices Unicode. */
export function getReadableFormula(atoms: AtomData[]): string {
  const counts: Record<string, number> = {};
  for (const atom of atoms) {
    counts[atom.type] = (counts[atom.type] ?? 0) + 1;
  }
  const sub = (n: number) => n === 1 ? '' : String(n).replace(/\d/g, d => '₀₁₂₃₄₅₆₇₈₉'[+d]);
  const order = [
    'C', 'H',
    ...Object.keys(counts).filter(el => el !== 'C' && el !== 'H').sort()
  ];
  return order
    .filter(el => counts[el] > 0)
    .map(el => `${el}${sub(counts[el])}`)
    .join('');
}

/** Busca la molécula en la base de datos. */
export function recognizeMolecule(atoms: AtomData[]): MoleculeInfo | null {
  if (atoms.length === 0) return null;
  const key = getMoleculeKey(atoms);
  return MOLECULE_DB[key] ?? null;
}

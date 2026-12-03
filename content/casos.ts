/**
 * Casos de proyectos reales (los mismos del pasillo de proyectos en /que-hacemos).
 * Sin cifras inventadas: cada resultado describe lo que el sistema hace, según su repositorio.
 */
export type CaseStudy = {
  id: string;
  name: string;
  sector: string;
  challenge: string;
  solution: string;
  results: string[];
  stack: string[];
  repo: string;
  /** Aclaración honesta del origen del proyecto (académico, propio…). */
  note?: string;
};

export const CASE_STUDIES: CaseStudy[] = [
  {
    id: 'restaurante',
    name: 'Pedidos para restaurante',
    sector: 'Restaurantes',
    challenge:
      'Las comandas en papel se pierden, cocina no entiende la letra y la cuenta se arma a mano al final de la noche.',
    solution:
      'Un sistema que corre en la red local del restaurante: el mesero toma el pedido en su celular y la comanda sale impresa sola en cocina y en barra.',
    results: [
      'Funciona sin internet, dentro de la red del local.',
      'Impresión directa en las impresoras de cocina y barra.',
      'Ingreso del mesero con código QR y PIN de 4 dígitos.',
    ],
    stack: ['React', 'Node.js', 'WebSockets'],
    repo: 'https://github.com/ThiagoVelez/gourmet_restaurant',
    note: 'Proyecto propio.',
  },
  {
    id: 'saludconecta',
    name: 'SaludConecta IPS',
    sector: 'Salud',
    challenge:
      'Una IPS necesita llevar al paciente de la admisión a la fórmula médica sin errores y cumpliendo la normativa colombiana.',
    solution:
      'Plataforma con admisión, triaje Manchester, historia clínica sellada con SHA-256 y fórmula médica con control de alergias.',
    results: [
      'Bloquea en menos de 150 ms una fórmula que choca con una alergia del paciente.',
      'Exporta RIPS en JSON e intercambia datos con HL7 FHIR R4.',
      'La historia clínica no se puede alterar después de cerrada.',
    ],
    stack: ['Go', 'React', 'MySQL', 'PWA'],
    repo: 'https://github.com/ThiagoVelez/Proyecto_felipe',
    note: 'Proyecto académico en equipo (COTECNOVA), como líder técnico.',
  },
  {
    id: 'educol',
    name: 'EduCol 3D',
    sector: 'Educación',
    challenge:
      'Un colegio maneja notas, asistencia, horarios y comunicación en herramientas separadas que no se hablan entre sí.',
    solution:
      'Gestión académica, campus virtual y red social escolar en un solo sistema, con vistas para cada rol del colegio.',
    results: [
      'Notas, asistencia, horarios y evaluaciones en un mismo lugar.',
      'Chat en tiempo real y red social del colegio.',
      'Laboratorios y visores en 3D para las clases.',
    ],
    stack: ['React', 'Three.js', 'Node.js', 'MySQL'],
    repo: 'https://github.com/ThiagoVelez/escuela3D',
    note: 'Proyecto propio.',
  },
];

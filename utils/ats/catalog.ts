/**
 * Opciones del Filtro ATS y palabras clave por área de trabajo.
 * Cada palabra clave es una lista de variantes (español e inglés): basta con encontrar una.
 * Las variantes se comparan sin tildes ni mayúsculas.
 */

export type Option<T extends string = string> = { value: T; label: string };

export const COUNTRIES = [
  { value: 'co', label: 'Colombia', lang: 'es' },
  { value: 'mx', label: 'México', lang: 'es' },
  { value: 'pe', label: 'Perú', lang: 'es' },
  { value: 'cl', label: 'Chile', lang: 'es' },
  { value: 'ar', label: 'Argentina', lang: 'es' },
  { value: 'ec', label: 'Ecuador', lang: 'es' },
  { value: 'es', label: 'España', lang: 'es' },
  { value: 'us', label: 'Estados Unidos', lang: 'en' },
  { value: 'ca', label: 'Canadá', lang: 'en' },
  { value: 'remoto', label: 'Remoto internacional', lang: 'en' },
] as const;
export type CountryCode = (typeof COUNTRIES)[number]['value'];

/** Países donde los ATS y las leyes antidiscriminación castigan datos personales (edad, foto, estado civil). */
export const STRICT_PRIVACY_COUNTRIES: readonly CountryCode[] = ['us', 'ca', 'es', 'remoto'];

export const SCHEDULES: Option[] = [
  { value: 'completo', label: 'Tiempo completo' },
  { value: 'medio', label: 'Medio tiempo' },
  { value: 'turnos', label: 'Por turnos' },
  { value: 'remoto', label: 'Remoto' },
  { value: 'hibrido', label: 'Híbrido' },
  { value: 'freelance', label: 'Freelance o por proyecto' },
  { value: 'practicas', label: 'Prácticas o pasantía' },
];

export const EDUCATION_LEVELS = [
  { value: 'bachiller', label: 'Bachiller', rank: 1 },
  { value: 'tecnico', label: 'Técnico', rank: 2 },
  { value: 'tecnologo', label: 'Tecnólogo', rank: 3 },
  { value: 'profesional', label: 'Profesional (graduado)', rank: 4 },
  { value: 'posgrado', label: 'Posgrado (especialización o maestría)', rank: 5 },
] as const;
export type EducationLevel = (typeof EDUCATION_LEVELS)[number]['value'];

export const EXPERIENCE_LEVELS = [
  { value: 'sin', label: 'Sin experiencia', minYears: 0, words: [150, 500] },
  { value: 'junior', label: 'Junior (menos de 2 años)', minYears: 0.5, words: [250, 650] },
  { value: 'intermedio', label: 'Intermedio (2 a 5 años)', minYears: 2, words: [350, 850] },
  { value: 'senior', label: 'Senior (más de 5 años)', minYears: 5, words: [450, 1100] },
] as const;
export type ExperienceLevel = (typeof EXPERIENCE_LEVELS)[number]['value'];

/** Palabras que delatan cada nivel de estudios en el CV (sin tildes, en minúscula). */
export const EDUCATION_MARKERS: Record<EducationLevel, string[]> = {
  bachiller: ['bachiller', 'bachillerato', 'secundaria', 'high school', 'educacion media', 'preparatoria'],
  tecnico: ['tecnico', 'technician', 'sena', 'tecnico laboral', 'auxiliar en'],
  tecnologo: ['tecnologo', 'tecnologia en', 'technologist', 'associate degree'],
  profesional: [
    'profesional en', 'universidad', 'university', 'ingeniero', 'ingenieria', 'licenciado', 'licenciatura',
    'pregrado', 'bachelor', 'administrador de empresas', 'contador publico', 'abogado', 'psicologo', 'enfermera jefe',
    'enfermero profesional', 'economista', 'disenador grafico', 'comunicador', 'graduado', 'titulo profesional',
  ],
  posgrado: ['especializacion', 'especialista en', 'maestria', 'magister', 'master', 'mba', 'doctorado', 'phd', 'posgrado', 'postgrado'],
};

export type JobArea = {
  value: string;
  label: string;
  keywords: string[][];
  /** ¿Se espera un enlace a portafolio o repositorio? */
  portfolio?: boolean;
};

const k = (...variants: string[]) => variants;

export const JOB_AREAS: JobArea[] = [
  {
    value: 'software',
    label: 'Desarrollo de software',
    portfolio: true,
    keywords: [
      k('javascript', 'js'), k('typescript'), k('python'), k('java'), k('sql', 'mysql', 'postgresql', 'postgres'),
      k('git', 'github', 'gitlab'), k('api', 'rest', 'apis'), k('react', 'angular', 'vue'), k('node', 'nodejs', 'node.js'),
      k('html'), k('css', 'tailwind', 'sass'), k('docker', 'contenedores'), k('aws', 'azure', 'gcp', 'nube', 'cloud'),
      k('pruebas', 'testing', 'tests', 'unit test', 'pruebas unitarias'), k('scrum', 'agile', 'agil', 'kanban'),
      k('backend', 'back-end'), k('frontend', 'front-end'), k('base de datos', 'bases de datos', 'database'),
      k('ci/cd', 'integracion continua', 'pipelines', 'devops'), k('linux'), k('arquitectura', 'microservicios'),
      k('c#', '.net', 'php', 'laravel', 'go', 'golang', 'rust', 'kotlin', 'swift'),
    ],
  },
  {
    value: 'datos',
    label: 'Datos y analítica',
    keywords: [
      k('sql'), k('python'), k('excel'), k('power bi', 'powerbi'), k('tableau', 'looker'), k('estadistica', 'statistics'),
      k('etl'), k('dashboard', 'tableros', 'tablero'), k('pandas', 'numpy'), k('machine learning', 'aprendizaje automatico'),
      k('modelado', 'modelos', 'modeling'), k('kpi', 'kpis', 'indicadores'), k('visualizacion', 'visualization'),
      k('limpieza de datos', 'data cleaning', 'calidad de datos'), k('rstudio', 'lenguaje r'), k('big data', 'spark', 'hadoop'),
      k('data warehouse', 'bodega de datos', 'datawarehouse'), k('analisis de datos', 'data analysis', 'analitica'),
      k('google analytics'), k('nube', 'cloud', 'aws', 'azure', 'bigquery'),
    ],
  },
  {
    value: 'soporte',
    label: 'Soporte TI e infraestructura',
    keywords: [
      k('soporte tecnico', 'help desk', 'mesa de ayuda', 'service desk'), k('redes', 'networking', 'tcp/ip'),
      k('windows', 'windows server'), k('linux'), k('active directory'), k('hardware'), k('software'), k('itil'),
      k('tickets', 'glpi', 'jira'), k('mantenimiento', 'mantenimiento preventivo', 'mantenimiento correctivo'),
      k('cableado', 'cableado estructurado'), k('servidores', 'servers'), k('virtualizacion', 'vmware', 'hyper-v'),
      k('backup', 'copias de seguridad', 'respaldo'), k('office 365', 'microsoft 365', 'office'), k('seguridad informatica', 'ciberseguridad', 'firewall'),
      k('impresoras'), k('vpn'), k('ccna', 'cisco'), k('atencion a usuarios', 'soporte a usuarios'),
    ],
  },
  {
    value: 'diseno',
    label: 'Diseño gráfico y UX/UI',
    portfolio: true,
    keywords: [
      k('figma'), k('photoshop'), k('illustrator'), k('adobe', 'creative cloud'), k('ux', 'experiencia de usuario'),
      k('ui', 'interfaz'), k('prototipos', 'prototipado', 'wireframes'), k('branding', 'identidad visual', 'identidad corporativa'),
      k('tipografia', 'typography'), k('diseno web', 'web design'), k('after effects', 'motion', 'animacion'),
      k('indesign', 'diagramacion', 'editorial'), k('investigacion de usuarios', 'user research', 'pruebas de usabilidad'),
      k('design system', 'sistema de diseno'), k('redes sociales', 'piezas graficas'), k('canva'), k('portafolio', 'portfolio', 'behance', 'dribbble'),
      k('premiere', 'edicion de video'),
    ],
  },
  {
    value: 'marketing',
    label: 'Marketing digital',
    keywords: [
      k('seo'), k('sem', 'google ads'), k('meta ads', 'facebook ads', 'pauta'), k('redes sociales', 'social media'),
      k('google analytics', 'analitica web'), k('email marketing', 'mailchimp'), k('contenido', 'content', 'copywriting'),
      k('estrategia digital', 'marketing digital'), k('kpi', 'kpis', 'metricas'), k('conversion', 'conversiones', 'cro'),
      k('crm', 'hubspot'), k('embudo', 'funnel'), k('community manager', 'comunidad'), k('campanas', 'campaigns'),
      k('presupuesto', 'budget', 'roi'), k('branding', 'marca'), k('tiktok', 'instagram', 'linkedin'), k('ecommerce', 'comercio electronico'),
    ],
  },
  {
    value: 'ventas',
    label: 'Ventas y comercial',
    keywords: [
      k('ventas', 'sales'), k('clientes', 'cartera de clientes'), k('metas', 'cumplimiento de metas', 'cuotas', 'presupuesto de ventas'),
      k('negociacion', 'negotiation'), k('prospeccion', 'prospectos', 'leads'), k('crm', 'salesforce', 'hubspot'),
      k('cierre', 'cierre de ventas'), k('asesor comercial', 'ejecutivo comercial', 'vendedor'), k('servicio al cliente', 'atencion al cliente'),
      k('b2b'), k('b2c'), k('fidelizacion', 'retencion'), k('cotizaciones', 'propuestas comerciales'), k('telemercadeo', 'televentas', 'call center'),
      k('canal', 'canales', 'distribucion'), k('postventa'), k('facturacion'), k('mercadeo'),
    ],
  },
  {
    value: 'cliente',
    label: 'Atención al cliente y call center',
    keywords: [
      k('servicio al cliente', 'atencion al cliente', 'customer service'), k('call center', 'contact center'),
      k('pqr', 'pqrs', 'peticiones quejas'), k('solucion de problemas', 'resolucion de problemas'), k('comunicacion asertiva', 'comunicacion'),
      k('crm'), k('chat', 'whatsapp', 'correo'), k('indicadores', 'kpi', 'nps', 'satisfaccion'), k('ventas cruzadas', 'upselling'),
      k('inbound', 'outbound'), k('empatia'), k('cobranza', 'cartera'), k('bilingue', 'ingles'), k('tickets', 'zendesk', 'freshdesk'),
      k('turnos'), k('tiempo de respuesta', 'aht'),
    ],
  },
  {
    value: 'administracion',
    label: 'Administración y oficina',
    keywords: [
      k('excel'), k('office', 'word', 'powerpoint'), k('archivo', 'gestion documental'), k('agenda', 'agendamiento'),
      k('facturacion', 'facturas'), k('proveedores'), k('compras', 'ordenes de compra'), k('inventario', 'inventarios'),
      k('atencion al cliente', 'servicio al cliente'), k('correspondencia'), k('caja', 'caja menor'), k('informes', 'reportes'),
      k('nomina'), k('erp', 'sap', 'siigo', 'world office', 'helisa'), k('procesos', 'procedimientos'), k('presupuesto'),
      k('asistente administrativo', 'auxiliar administrativo'), k('recepcion'),
    ],
  },
  {
    value: 'contabilidad',
    label: 'Contabilidad y finanzas',
    keywords: [
      k('contabilidad', 'contable'), k('niif', 'ifrs'), k('impuestos', 'tributaria', 'iva', 'retencion en la fuente'),
      k('estados financieros'), k('conciliaciones', 'conciliacion bancaria'), k('nomina'), k('cartera'), k('cuentas por pagar', 'tesoreria'),
      k('excel'), k('siigo', 'sap', 'world office', 'helisa', 'alegra'), k('presupuesto', 'presupuestos'), k('auditoria'),
      k('costos'), k('facturacion electronica', 'facturacion'), k('dian'), k('flujo de caja', 'cash flow'), k('analisis financiero'),
      k('cierre contable', 'cierres'),
    ],
  },
  {
    value: 'rrhh',
    label: 'Recursos humanos',
    keywords: [
      k('seleccion', 'reclutamiento', 'recruitment'), k('nomina', 'payroll'), k('contratacion'), k('bienestar', 'clima laboral'),
      k('capacitacion', 'formacion'), k('evaluacion de desempeno', 'desempeno'), k('sst', 'seguridad y salud en el trabajo', 'sg-sst'),
      k('legislacion laboral', 'derecho laboral'), k('entrevistas'), k('onboarding', 'induccion'), k('pruebas psicotecnicas'),
      k('hris', 'software de nomina'), k('indicadores', 'kpi'), k('rotacion'), k('seguridad social', 'afiliaciones'),
      k('cultura organizacional'), k('perfiles de cargo'),
    ],
  },
  {
    value: 'logistica',
    label: 'Logística y bodega',
    keywords: [
      k('inventario', 'inventarios'), k('bodega', 'almacen', 'warehouse'), k('despachos', 'despacho'), k('recepcion de mercancia'),
      k('picking', 'alistamiento'), k('montacargas'), k('wms', 'sap'), k('cadena de suministro', 'supply chain'),
      k('distribucion', 'rutas'), k('transporte'), k('kardex'), k('compras'), k('importaciones', 'exportaciones', 'comercio exterior'),
      k('indicadores', 'kpi'), k('5s', 'lean'), k('control de calidad'), k('excel'), k('trazabilidad'),
    ],
  },
  {
    value: 'salud',
    label: 'Salud y enfermería',
    keywords: [
      k('pacientes', 'paciente'), k('atencion', 'cuidado'), k('historia clinica', 'historias clinicas'), k('urgencias'),
      k('hospitalizacion'), k('signos vitales'), k('administracion de medicamentos', 'medicamentos'), k('bioseguridad'),
      k('rethus', 'tarjeta profesional'), k('bls', 'acls', 'soporte vital'), k('protocolos', 'guias'), k('procedimientos'),
      k('ips', 'eps'), k('promocion y prevencion', 'pyp'), k('triage'), k('uci', 'cuidados intensivos'), k('farmacia'),
    ],
  },
  {
    value: 'educacion',
    label: 'Educación y docencia',
    keywords: [
      k('docente', 'profesor', 'maestro'), k('planeacion', 'planeacion de clases', 'plan de clase'), k('evaluacion'),
      k('curriculo', 'pei'), k('pedagogia', 'didactica'), k('aula', 'estudiantes'), k('tic', 'herramientas digitales', 'classroom', 'moodle'),
      k('inclusion', 'educacion inclusiva'), k('proyectos de aula', 'proyectos'), k('licenciatura', 'licenciado'),
      k('primaria', 'secundaria', 'preescolar'), k('ingles', 'bilingue'), k('competencias'), k('padres de familia'), k('convivencia'),
    ],
  },
  {
    value: 'produccion',
    label: 'Ingeniería y producción',
    keywords: [
      k('produccion'), k('procesos', 'mejora de procesos'), k('lean', 'lean manufacturing'), k('six sigma', 'seis sigma'),
      k('calidad', 'iso 9001'), k('mantenimiento'), k('indicadores', 'kpi', 'oee'), k('autocad', 'solidworks'),
      k('planeacion de la produccion', 'programacion de produccion'), k('costos'), k('seguridad industrial', 'sst', 'hseq'),
      k('5s'), k('kaizen', 'mejora continua'), k('inventarios'), k('excel'), k('proyectos'), k('normas', 'normatividad'),
    ],
  },
  {
    value: 'agro',
    label: 'Agro y agroindustria',
    keywords: [
      k('cultivos', 'cultivo'), k('agronomia', 'agronomo'), k('fertilizacion', 'nutricion vegetal'), k('riego'),
      k('plagas', 'manejo integrado de plagas', 'mip'), k('cosecha', 'poscosecha'), k('buenas practicas agricolas', 'bpa', 'globalgap'),
      k('ica'), k('ganaderia', 'pecuario', 'bovinos'), k('suelos'), k('produccion agricola'), k('asistencia tecnica'),
      k('inocuidad', 'calidad'), k('trazabilidad'), k('agroindustria'), k('cafe', 'aguacate', 'cana', 'frutales'),
    ],
  },
  {
    value: 'otro',
    label: 'Otra área (pega la oferta abajo)',
    keywords: [],
  },
];

/** Verbos de acción que los reclutadores y ATS valoran al describir logros. */
export const ACTION_VERBS = [
  'lidere', 'lidero', 'liderar', 'dirigi', 'coordine', 'implemente', 'desarrolle', 'disene', 'cree', 'construi', 'optimice',
  'mejore', 'aumente', 'reduje', 'logre', 'gestione', 'administre', 'planifique', 'ejecute', 'automatice', 'negocie',
  'capacite', 'supervise', 'organice', 'analice', 'resolvi', 'lance', 'migre', 'integre', 'estandarice', 'documente',
  'atendi', 'vendi', 'implementacion', 'desarrollo de', 'responsable de',
  'led', 'managed', 'developed', 'designed', 'built', 'created', 'implemented', 'improved', 'increased', 'reduced',
  'achieved', 'launched', 'optimized', 'automated', 'negotiated', 'coordinated', 'delivered', 'resolved', 'trained',
];

/** Encabezados de sección que los ATS reconocen. */
export const SECTION_HEADINGS: Record<string, { label: string; required: boolean; patterns: string[] }> = {
  perfil: {
    label: 'Perfil o resumen profesional',
    required: true,
    patterns: ['perfil', 'perfil profesional', 'resumen', 'resumen profesional', 'acerca de mi', 'sobre mi', 'summary', 'profile', 'objetivo profesional', 'about me'],
  },
  experiencia: {
    label: 'Experiencia laboral',
    required: true,
    patterns: ['experiencia', 'experiencia laboral', 'experiencia profesional', 'historial laboral', 'experience', 'work experience', 'employment'],
  },
  educacion: {
    label: 'Educación o formación',
    required: true,
    patterns: ['educacion', 'formacion', 'formacion academica', 'estudios', 'education', 'academic', 'academica'],
  },
  habilidades: {
    label: 'Habilidades o competencias',
    required: true,
    patterns: ['habilidades', 'competencias', 'conocimientos', 'skills', 'aptitudes', 'herramientas', 'tecnologias'],
  },
  idiomas: {
    label: 'Idiomas',
    required: false,
    patterns: ['idiomas', 'idioma', 'languages', 'language'],
  },
  certificaciones: {
    label: 'Cursos o certificaciones',
    required: false,
    patterns: ['certificaciones', 'certificados', 'cursos', 'certifications', 'licenses', 'capacitaciones', 'formacion complementaria'],
  },
};

/** Palabras vacías: no cuentan como palabras clave al leer una oferta. */
export const STOPWORDS = new Set(
  (
    'de la el en y a los las del se con por un una para es al lo como mas o pero sus le ya fue este esta son entre cuando muy sin sobre ' +
    'tambien me hasta hay donde quien desde todo nos durante todos uno les ni contra otros ese eso ante ellos e esto mi antes algunos que ' +
    'unos yo otro otras otra el tanto esa estos mucho quienes nada muchos cual poco ella estar estas algunas algo nosotros tu te ti tus ' +
    'ser tener hacer debe deben puede pueden sera seran nuestra nuestro nuestros nuestras empresa cargo buscamos requisitos funciones ' +
    'ofrecemos importante deseable experiencia anos minimo manejo conocimiento conocimientos persona personas trabajo equipo area ' +
    'the and for with you your our are will have has this that from all who about years job role team work company'
  ).split(' '),
);

/**
 * Páginas de servicio (/servicios/<slug>). Datos puros: este archivo también lo lee
 * vite.config.ts para generar el sitemap, así que no debe importar React ni íconos.
 */

export type ServiceIcon = 'web' | 'apps' | 'powerbi' | 'datos' | 'cloud' | 'agro' | 'ia';

export type Service = {
  slug: string;
  icon: ServiceIcon;
  /** Nombre corto para menús y tarjetas. */
  name: string;
  /** Frase de una línea para tarjetas. */
  short: string;
  /** Título y descripción para Google. */
  seoTitle: string;
  seoDescription: string;
  /** Encabezado y párrafo principal de la página. */
  headline: string;
  intro: string;
  /** Situaciones en las que este servicio ayuda. */
  forWho: string[];
  /** Lo que se entrega. */
  deliverables: { title: string; text: string }[];
  stack: string[];
  faq: { q: string; a: string }[];
  /** Asunto del formulario de contacto (debe existir en ContactoPage). */
  contactSubject: string;
  /** Herramienta del sitio relacionada (/aplicacion-web?app=...). */
  demo?: { app: string; label: string };
};

export const SERVICES: Service[] = [
  {
    slug: 'paginas-web',
    icon: 'web',
    name: 'Páginas web y software web',
    short: 'Sitios rápidos, adaptables al celular y fáciles de encontrar en Google.',
    seoTitle: 'Diseño y desarrollo de páginas web en el Valle del Cauca',
    seoDescription:
      'Páginas web corporativas, landing pages, tiendas y aplicaciones web a medida. Rápidas, seguras y listas para Google. Desde La Unión, Valle del Cauca.',
    headline: 'Una página web que trabaja para tu negocio',
    intro:
      'Diseñamos y programamos sitios corporativos, páginas de aterrizaje, tiendas en línea y aplicaciones web completas. Cada proyecto se construye a medida: sin plantillas pesadas, con buena velocidad en el celular y la estructura que Google necesita para mostrarte.',
    forWho: [
      'Tu negocio aún no tiene página o la que tiene se ve desactualizada.',
      'Necesitas que los clientes te encuentren en Google y te escriban.',
      'Quieres vender en línea o recibir reservas sin depender de terceros.',
      'Tu empresa necesita un sistema web interno (inventario, pedidos, reportes).',
    ],
    deliverables: [
      { title: 'Diseño a medida', text: 'Pantallas pensadas para tu cliente, adaptadas a celular, tableta y computador.' },
      { title: 'SEO técnico', text: 'Títulos, descripciones, mapa del sitio y datos estructurados para buscadores.' },
      { title: 'Seguridad', text: 'HTTPS, cabeceras de seguridad y formularios protegidos contra spam.' },
      { title: 'Publicación', text: 'Dominio, hosting y acompañamiento después del lanzamiento.' },
    ],
    stack: ['React', 'TypeScript', 'Vite', 'Tailwind CSS', 'Python · FastAPI', 'Netlify'],
    faq: [
      {
        q: '¿Cuánto se demora una página web?',
        a: 'Una página de presentación suele estar lista en pocas semanas; un sistema web depende de sus módulos. Al cotizar te damos un cronograma por entregas.',
      },
      {
        q: '¿Puedo editar el contenido yo mismo?',
        a: 'Sí. Si lo necesitas, incluimos un panel para cambiar textos, fotos y productos sin tocar código.',
      },
      {
        q: '¿La página queda a mi nombre?',
        a: 'Sí. El dominio y el código son tuyos; te entregamos los accesos al terminar.',
      },
    ],
    contactSubject: 'Desarrollo de Páginas Web & Software Web',
    demo: { app: 'cotizador', label: 'Arma tu cotización en línea' },
  },
  {
    slug: 'power-bi',
    icon: 'powerbi',
    name: 'Análisis y dashboards con Power BI',
    short: 'Tableros claros para decidir con datos, no con intuición.',
    seoTitle: 'Dashboards en Power BI y análisis de datos para empresas',
    seoDescription:
      'Creamos dashboards en Power BI a partir de tus Excel, bases de datos o sistemas contables: ventas, inventario, cartera y producción en un solo tablero.',
    headline: 'Tus números en un tablero que se entiende de un vistazo',
    intro:
      'Conectamos tus fuentes de información —Excel, bases de datos, sistemas contables o de ventas— y las convertimos en dashboards de Power BI que se actualizan solos. Ves ventas, inventario, cartera o producción sin armar informes a mano cada semana.',
    forWho: [
      'Cada mes alguien pasa días armando el mismo informe en Excel.',
      'La información está repartida en varios archivos y nadie confía en las cifras.',
      'Necesitas indicadores para tu junta, tus socios o un banco.',
      'Quieres saber qué producto, vendedor o sede rinde más.',
    ],
    deliverables: [
      { title: 'Modelo de datos', text: 'Limpieza y unión de tus fuentes para que las cifras cuadren.' },
      { title: 'Dashboards', text: 'Tableros con filtros por fecha, sede, producto o vendedor.' },
      { title: 'Actualización automática', text: 'Programamos la actualización para que siempre veas datos al día.' },
      { title: 'Capacitación', text: 'Te enseñamos a leer, filtrar y compartir los tableros.' },
    ],
    stack: ['Power BI', 'Power Query', 'DAX', 'Excel', 'SQL', 'Python'],
    faq: [
      {
        q: '¿Necesito licencia de Power BI?',
        a: 'Para crear y ver tableros en tu computador basta Power BI Desktop, que es gratuito. Para compartirlos en línea con tu equipo se requiere una licencia Pro por usuario; te asesoramos según tu caso.',
      },
      {
        q: '¿Sirve si mis datos están en Excel?',
        a: 'Sí. Es el punto de partida más común: organizamos esos archivos y los conectamos al tablero.',
      },
      {
        q: '¿Mis datos quedan seguros?',
        a: 'Trabajamos con acuerdos de confidencialidad y solo con los accesos estrictamente necesarios.',
      },
    ],
    contactSubject: 'Análisis y Dashboards con Power BI',
    demo: { app: 'etl', label: 'Prueba nuestra herramienta de análisis de datos' },
  },
  {
    slug: 'datos-etl',
    icon: 'datos',
    name: 'Análisis y ETL de datos',
    short: 'Del Excel desordenado a datos limpios y listos para usar.',
    seoTitle: 'Limpieza, integración y ETL de datos para empresas',
    seoDescription:
      'Automatizamos la extracción, limpieza y unión de datos de Excel, CSV, bases de datos y APIs. Procesos ETL a medida para empresas en Colombia.',
    headline: 'Datos limpios, procesos automáticos',
    intro:
      'Automatizamos el trabajo repetitivo con datos: juntar archivos, corregir formatos, quitar duplicados y dejar todo listo para informes, tableros o tu sistema contable.',
    forWho: [
      'Copias y pegas información entre archivos todas las semanas.',
      'Tus reportes tienen errores porque los datos llegan en formatos distintos.',
      'Necesitas migrar información de un sistema viejo a uno nuevo.',
    ],
    deliverables: [
      { title: 'Diagnóstico', text: 'Revisamos tus fuentes y encontramos los problemas de calidad.' },
      { title: 'Proceso ETL', text: 'Scripts que extraen, transforman y cargan los datos sin intervención manual.' },
      { title: 'Validaciones', text: 'Alertas cuando un dato llega incompleto o fuera de rango.' },
      { title: 'Documentación', text: 'Explicamos cada paso para que tu equipo pueda mantenerlo.' },
    ],
    stack: ['Python', 'Pandas', 'SQL', 'Excel', 'CSV · JSON'],
    faq: [
      {
        q: '¿Cuál es la diferencia con Power BI?',
        a: 'El ETL prepara y ordena los datos; Power BI los muestra. Muchas veces hacemos los dos.',
      },
    ],
    contactSubject: 'Analítica & Pipelines de Datos (ETL)',
    demo: { app: 'etl', label: 'Abrir la herramienta ETL' },
  },
  {
    slug: 'inteligencia-artificial',
    icon: 'ia',
    name: 'Inteligencia artificial y automatización',
    short: 'Asistentes y automatizaciones con IA aplicadas a tu operación.',
    seoTitle: 'Implementación de inteligencia artificial en empresas',
    seoDescription:
      'Integramos inteligencia artificial en tus procesos: asistentes, clasificación de documentos, respuestas automáticas y extracción de datos.',
    headline: 'IA aplicada a problemas reales de tu negocio',
    intro:
      'Integramos modelos de inteligencia artificial en tu operación: asistentes que responden preguntas frecuentes, lectura automática de documentos y facturas, clasificación de solicitudes y resúmenes. Siempre con control humano y cuidando la privacidad de tus datos.',
    forWho: [
      'Tu equipo responde las mismas preguntas una y otra vez.',
      'Recibes documentos (facturas, órdenes, formularios) que alguien transcribe a mano.',
      'Quieres probar IA pero no sabes por dónde empezar ni cuánto cuesta.',
    ],
    deliverables: [
      { title: 'Caso de uso', text: 'Identificamos dónde la IA ahorra tiempo de verdad.' },
      { title: 'Prototipo', text: 'Una prueba pequeña y medible antes de invertir más.' },
      { title: 'Integración', text: 'Conexión con tu web, tu correo o tus sistemas.' },
      { title: 'Privacidad', text: 'Reglas claras sobre qué datos se envían y cuáles no.' },
    ],
    stack: ['Modelos de lenguaje', 'APIs de IA', 'Python', 'Automatización'],
    faq: [
      {
        q: '¿La IA reemplaza a mi equipo?',
        a: 'No es la idea. La usamos para quitar tareas repetitivas y que tu equipo se enfoque en lo importante.',
      },
    ],
    contactSubject: 'Inteligencia Artificial y Automatización',
  },
  {
    slug: 'agrotech',
    icon: 'agro',
    name: 'AgroTech Valle',
    short: 'Software para fincas, cultivos y ganadería del Valle del Cauca.',
    seoTitle: 'AgroTech Valle: software para fincas, cultivos y ganadería',
    seoDescription:
      'Tecnología para el campo del Valle del Cauca: control de lotes, ganadería, costos de producción, registros sin conexión y tableros para la finca.',
    headline: 'AgroTech Valle: tecnología hecha para el campo',
    intro:
      'Nacimos en La Unión, Valle del Cauca, rodeados de cultivos y fincas. AgroTech Valle es nuestra línea de software para el sector agropecuario: registros de campo que funcionan sin señal, control de lotes y ganado, costos de producción y tableros para tomar decisiones en la finca.',
    forWho: [
      'Llevas los registros de la finca en cuadernos o en el celular, sin orden.',
      'No sabes con precisión cuánto te cuesta producir por lote o por animal.',
      'Necesitas registrar datos en campo donde no hay señal.',
      'Una asociación o cooperativa necesita consolidar información de varios productores.',
    ],
    deliverables: [
      { title: 'Registro en campo', text: 'App que funciona sin internet y sincroniza al volver la señal.' },
      { title: 'Lotes y ganado', text: 'Seguimiento de siembras, labores, pesajes, sanidad y producción.' },
      { title: 'Costos', text: 'Costo por lote, por cosecha o por animal, con reportes claros.' },
      { title: 'Tableros', text: 'Indicadores de la finca o de la asociación en un solo lugar.' },
    ],
    stack: ['Kotlin', 'React', 'Python', 'Power BI', 'Modelación matemática'],
    faq: [
      {
        q: '¿Sirve para una finca pequeña?',
        a: 'Sí. Empezamos por lo básico (registros y costos) y crece contigo.',
      },
      {
        q: '¿Puedo probar algo antes?',
        a: 'Sí: en este sitio está AgroTech 360, una demostración gratuita con modelos de crecimiento y gestión ganadera.',
      },
    ],
    contactSubject: 'Soluciones Agropecuarias (AgroTech)',
    demo: { app: 'agrotech', label: 'Probar AgroTech 360 gratis' },
  },
];

export const findService = (slug: string) => SERVICES.find((s) => s.slug === slug);

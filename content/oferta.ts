/**
 * Oferta principal para negocios locales (/negocio-en-linea). Datos puros: sin React ni íconos.
 *
 * PRECIO: mientras `price` sea null, la página no muestra un valor y ofrece "pedir el precio".
 * Cuando lo definas, escríbelo en pesos sin puntos, por ejemplo 890000.
 */
export const OFFER = {
  slug: 'negocio-en-linea',
  /** Nombre corto para menús y botones. */
  shortName: 'Tu negocio en línea en 7 días',
  headline: 'Tu negocio en Google y en WhatsApp en 7 días',
  intro:
    'Página web profesional, ficha de Google Maps y botón de WhatsApp para que tus clientes te encuentren y te escriban. Para negocios del Valle del Cauca, con precio fijo y sin letra pequeña.',
  /** Precio fijo en COP, o null para no mostrarlo todavía. */
  price: null as number | null,
  /** Días hábiles desde que recibimos tu información hasta publicar. */
  days: 7,
  /** Asunto del formulario de contacto (debe existir en ContactoPage). */
  contactSubject: 'Tu negocio en línea en 7 días',
  includes: [
    {
      title: 'Página web de una sección',
      text: 'Quiénes son, qué ofrecen, fotos, horarios, ubicación y contacto. Rápida y pensada primero para el celular.',
    },
    {
      title: 'Ficha de Google (Maps)',
      text: 'Creamos o mejoramos tu Perfil de Empresa en Google para que aparezcas cuando te busquen en tu municipio.',
    },
    {
      title: 'Botón de WhatsApp',
      text: 'Tus clientes te escriben con un toque, con un mensaje ya escrito que te dice desde dónde llegaron.',
    },
    {
      title: 'Dominio propio a tu nombre',
      text: 'Una dirección como tunegocio.com registrada a tu nombre: la página es tuya, no nuestra.',
    },
    {
      title: 'Lista para Google',
      text: 'Títulos, descripción, datos de tu negocio y ubicación preparados para que Google entienda qué haces y dónde.',
    },
    {
      title: 'Segura y con formulario',
      text: 'Conexión cifrada (HTTPS), formulario de contacto protegido contra spam y aviso de privacidad.',
    },
  ],
  forWho: [
    'Restaurantes y cafeterías',
    'Tiendas y almacenes',
    'Consultorios y profesionales de la salud',
    'Fincas turísticas y hospedajes',
    'Talleres y servicios técnicos',
    'Viveros y negocios agropecuarios',
  ],
  steps: [
    { day: 'Día 1', title: 'Conversación de 20 minutos', text: 'Nos cuentas de tu negocio y nos envías fotos, logo (si tienes), horarios y servicios.' },
    { day: 'Días 2–3', title: 'Primera versión', text: 'Te mostramos la página funcionando en tu celular para que la revises.' },
    { day: 'Días 4–5', title: 'Ajustes', text: 'Cambiamos lo que quieras: textos, fotos, colores y orden.' },
    { day: 'Días 6–7', title: 'Publicación', text: 'Publicamos con tu dominio, activamos la ficha de Google y te explicamos cómo funciona todo.' },
  ],
  youProvide: ['Nombre y logo del negocio (si tienes)', '5 a 10 fotos de tu negocio o productos', 'Horarios, dirección y teléfono', 'Los servicios o productos que quieres mostrar'],
  faq: [
    {
      q: '¿Necesito saber de tecnología?',
      a: 'No. Tú nos das la información de tu negocio y nosotros hacemos todo lo técnico. Al final te explicamos lo necesario en palabras sencillas.',
    },
    {
      q: '¿La página queda a mi nombre?',
      a: 'Sí. El dominio se registra a tu nombre y te entregamos los accesos. Si algún día quieres cambiar de proveedor, te la llevas.',
    },
    {
      q: '¿Cuánto cuesta mantenerla?',
      a: 'El dominio se renueva una vez al año y lo pagas directamente a tu nombre. Para una página de este tamaño el alojamiento puede ser gratuito; te explicamos las opciones antes de empezar.',
    },
    {
      q: '¿Puedo pedir cambios después?',
      a: 'Sí. Durante los primeros 30 días los ajustes pequeños (textos, fotos, horarios) no tienen costo. Después los cotizamos según lo que necesites.',
    },
    {
      q: '¿Y si ya tengo una página?',
      a: 'La revisamos contigo. Si ya funciona, te ayudamos con la ficha de Google y WhatsApp; si está lenta o desactualizada, la renovamos.',
    },
  ],
};

const cop = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });

/** Precio listo para mostrar, o null si todavía no se ha definido. */
export const offerPrice = (): string | null => (typeof OFFER.price === 'number' && OFFER.price > 0 ? cop.format(OFFER.price) : null);

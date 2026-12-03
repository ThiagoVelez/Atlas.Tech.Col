/**
 * DATOS DEL NEGOCIO — el único archivo que tienes que editar para activar lo que falta.
 *
 * Todo lo que está en null o vacío se muestra en "modo seguro": el botón o la sección
 * aparece sin inventar datos (o no aparece) hasta que pongas el valor real.
 */

/** Número de WhatsApp con indicativo, solo dígitos. Ejemplo: '573001234567'. null = botón "próximamente". */
export const WHATSAPP_NUMBER: string | null = null;

/** Mensaje con el que se abre el chat de WhatsApp. */
export const WHATSAPP_GREETING = 'Hola Atlas Tech Col, vengo de su página web y quiero información sobre un proyecto.';

/**
 * Enlace para agendar una llamada (Calendly, Google Calendar "citas", Cal.com…).
 * Debe empezar por https://. null = el botón lleva al formulario de contacto con el asunto ya puesto.
 */
export const SCHEDULING_URL: string | null = null;

/** Correo oficial. */
export const CONTACT_EMAIL = 'atlastechcol@gmail.com';

/** Perfil de Instagram. */
export const INSTAGRAM_URL = 'https://www.instagram.com/atlas.tech.col/';

/**
 * Testimonios REALES de clientes. Mientras la lista esté vacía, la sección de testimonios
 * no aparece (solo se muestran los casos de proyectos). Pide permiso al cliente antes de publicarlo.
 *
 * Ejemplo:
 * { quote: 'Texto exacto del cliente.', name: 'Nombre Apellido', role: 'Cargo, Empresa', city: 'Cali' }
 */
export type Testimonial = { quote: string; name: string; role: string; city?: string };
export const TESTIMONIALS: Testimonial[] = [];

/** Devuelve el enlace de WhatsApp listo, o null si todavía no hay número. */
export const whatsappLink = (text: string = WHATSAPP_GREETING): string | null => {
  const digits = (WHATSAPP_NUMBER ?? '').replace(/\D/g, '');
  if (digits.length < 10) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
};

/** Solo se aceptan enlaces https para agendar (evita javascript: u otros esquemas). */
export const schedulingLink = (): string | null => {
  if (!SCHEDULING_URL) return null;
  try {
    const url = new URL(SCHEDULING_URL);
    return url.protocol === 'https:' ? url.toString() : null;
  } catch {
    return null;
  }
};

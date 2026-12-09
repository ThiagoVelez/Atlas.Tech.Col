/**
 * Validación del formulario de contacto en el servidor. Los mismos límites que el formulario de la
 * página y que el backend local (backend/schemas/contact.py): nunca se confía en lo que valida el navegador.
 */
export const LIMITS = { name: 100, email: 120, phone: 30, subject: 150, message: 3000, policyVersion: 40 } as const;
const MIN = { name: 2, message: 3 } as const;

/** Sin nada que se parezca a una cabecera de correo: nombre y asunto van en una sola línea. */
const oneLine = (value: string) => value.replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, ' ').replace(/\s+/g, ' ').trim();
/** El mensaje conserva los saltos de línea, pero no otros caracteres de control. */
const cleanBody = (value: string) => value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim();

const EMAIL_REGEX = /^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$/;

export type ContactData = {
  name: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
  policyVersion: string | null;
};

export type ContactIssue = { campo: string; mensaje: string };

export type ContactResult =
  | { ok: true; data: ContactData; issues?: undefined }
  | { ok: false; issues: ContactIssue[]; data?: undefined };

const text = (raw: Record<string, unknown>, key: string) => (typeof raw[key] === 'string' ? (raw[key] as string) : null);

export const validateContact = (raw: unknown): ContactResult => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, issues: [{ campo: 'body', mensaje: 'La solicitud no es válida.' }] };
  }
  const body = raw as Record<string, unknown>;
  const issues: ContactIssue[] = [];

  const name = oneLine(text(body, 'name') ?? '');
  if (name.length < MIN.name || name.length > LIMITS.name) {
    issues.push({ campo: 'name', mensaje: `El nombre debe tener entre ${MIN.name} y ${LIMITS.name} caracteres.` });
  }

  const email = (text(body, 'email') ?? '').trim().toLowerCase();
  if (email.length > LIMITS.email || !EMAIL_REGEX.test(email)) {
    issues.push({ campo: 'email', mensaje: 'El formato del correo electrónico es inválido.' });
  }

  const phoneRaw = text(body, 'phone') ?? '';
  const phone = phoneRaw.replace(/[^0-9+()\- ]/g, '').trim();
  if (phone.length > LIMITS.phone) issues.push({ campo: 'phone', mensaje: `El teléfono admite hasta ${LIMITS.phone} caracteres.` });

  const subject = oneLine(text(body, 'subject') ?? '');
  if (subject.length < 2 || subject.length > LIMITS.subject) {
    issues.push({ campo: 'subject', mensaje: `El asunto debe tener entre 2 y ${LIMITS.subject} caracteres.` });
  }

  const message = cleanBody(text(body, 'message') ?? '');
  if (message.length < MIN.message || message.length > LIMITS.message) {
    issues.push({ campo: 'message', mensaje: `El mensaje debe tener entre ${MIN.message} y ${LIMITS.message} caracteres.` });
  }

  // La autorización de datos (Ley 1581 de 2012) es obligatoria; se guarda con el mensaje como prueba.
  if (body.consent !== true) issues.push({ campo: 'consent', mensaje: 'Debes autorizar el tratamiento de tus datos.' });
  const policyVersion = oneLine(text(body, 'policyVersion') ?? '').slice(0, LIMITS.policyVersion) || null;

  if (issues.length) return { ok: false, issues };
  return { ok: true, data: { name, email, phone: phone || null, subject, message, policyVersion } };
};

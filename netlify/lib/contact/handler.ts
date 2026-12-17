/**
 * Manejador de POST /api/contact. Valida en el servidor, frena el spam (campo trampa y límite por IP),
 * guarda el mensaje en Supabase y lo envía por correo con Resend. Las claves (SUPABASE_SECRET_KEY y
 * RESEND_API_KEY) viven solo aquí, en las variables de entorno del servidor: nunca llegan al navegador.
 */
import { readLimited } from '../ia/body';
import { allowedOrigins } from '../ia/config';
import { clientEmail, ownerEmail, type Email } from './email';
import { validateContact, type ContactData } from './validate';

export const MAX_BODY_CHARS = 16 * 1024;
const TIMEOUT_MS = 10_000;
const DEFAULT_FROM = 'onboarding@resend.dev';

export type ContactDeps = {
  env: Record<string, string | undefined>;
  fetchImpl: typeof fetch;
  allow: (key: string, now: number) => boolean;
  allowGlobal: (key: string, now: number) => boolean;
  now: () => number;
};

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Type': 'application/json; charset=utf-8' },
  });

const clientIp = (req: Request) =>
  req.headers.get('x-nf-client-connection-ip')?.trim() || req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';

/** Código de referencia de 8 caracteres hexadecimales, el mismo formato que usaba el formulario. */
export const makeTicket = () => {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  return `ATLAS-${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
};

const httpsUrl = (value: string | undefined) => {
  try {
    const url = new URL(value ?? '');
    return url.protocol === 'https:' ? url.origin : null;
  } catch {
    return null;
  }
};

const withTimeout = (ms: number) => AbortSignal.timeout(ms);

const MAX_TOKEN_CHARS = 4096;
const JWT_SHAPE = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;

/**
 * Correo comprobado de quien envía: solo si trae una sesión de Supabase válida y su cuenta ya confirmó el
 * correo. Así la confirmación nunca sale hacia una dirección que la persona no demostró que es suya
 * (el formulario no sirve para mandarle correos a un tercero). null si no hay sesión o no se pudo comprobar.
 */
export const verifiedSenderEmail = async (req: Request, deps: ContactDeps): Promise<string | null> => {
  const token = /^Bearer\s+(\S+)$/i.exec(req.headers.get('authorization') ?? '')?.[1];
  if (!token || token.length > MAX_TOKEN_CHARS || !JWT_SHAPE.test(token)) return null;
  const base = httpsUrl(deps.env.SUPABASE_URL || deps.env.VITE_SUPABASE_URL);
  const apikey = (deps.env.SUPABASE_PUBLISHABLE_KEY || deps.env.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim();
  if (!base || !apikey) return null;
  try {
    const res = await deps.fetchImpl(`${base}/auth/v1/user`, {
      method: 'GET',
      headers: { apikey, Authorization: `Bearer ${token}` },
      signal: withTimeout(5_000),
    });
    if (!res.ok) {
      res.body?.cancel().catch(() => {});
      return null;
    }
    const user = (await res.json()) as { email?: unknown; email_confirmed_at?: unknown; is_anonymous?: unknown } | null;
    if (!user || user.is_anonymous === true || typeof user.email !== 'string' || !user.email_confirmed_at) return null;
    return user.email.trim().toLowerCase();
  } catch {
    return null;
  }
};

/** Inserta la fila con la clave secreta (salta RLS, que no deja insertar a nadie más). null = no configurado. */
const saveMessage = async (deps: ContactDeps, data: ContactData, ticket: string): Promise<boolean | null> => {
  const base = httpsUrl(deps.env.SUPABASE_URL || deps.env.VITE_SUPABASE_URL);
  const key = deps.env.SUPABASE_SECRET_KEY?.trim();
  if (!base || !key) return null;
  try {
    const res = await deps.fetchImpl(`${base}/rest/v1/contact_messages`, {
      method: 'POST',
      headers: { apikey: key, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({
        ticket,
        name: data.name,
        email: data.email,
        phone: data.phone,
        subject: data.subject,
        message: data.message,
        consent_policy_version: data.policyVersion,
      }),
      signal: withTimeout(TIMEOUT_MS),
    });
    if (!res.ok) logFailure('supabase', ticket, await failureDetail(res));
    return res.ok;
  } catch (err) {
    logFailure('supabase', ticket, err instanceof Error ? err.name : 'error');
    return false;
  }
};

/**
 * Causa de un fallo para los logs: solo el estado HTTP y el código corto del error (por ejemplo 42501 o
 * validation_error). Nunca el texto completo de la respuesta: Postgres y Resend pueden repetir en él
 * valores de la fila o direcciones de correo, que son datos personales.
 */
const failureDetail = async (res: Response) => {
  let code = '';
  try {
    const body = (await res.json()) as { code?: unknown; name?: unknown };
    const raw = typeof body.code === 'string' ? body.code : typeof body.name === 'string' ? body.name : '';
    code = raw.replace(/[^A-Za-z0-9_.-]/g, '').slice(0, 40);
  } catch {
    /* la respuesta no era JSON */
  }
  return `HTTP ${res.status}${code ? ` ${code}` : ''}`;
};

/** Deja rastro en los logs de la función sin datos del cliente ni claves: solo servicio, ticket y causa. */
const logFailure = (service: 'supabase' | 'resend', ticket: string, detail: string) => {
  console.error(`[contacto] Falló ${service} para ${ticket}: ${detail}`);
};

const sendEmail = async (
  deps: ContactDeps,
  to: string,
  email: Email,
  extra: { replyTo?: string; idempotencyKey: string },
): Promise<boolean | null> => {
  const key = deps.env.RESEND_API_KEY?.trim();
  if (!key) return null;
  const from = deps.env.CONTACT_FROM_EMAIL?.trim() || DEFAULT_FROM;
  try {
    const res = await deps.fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': extra.idempotencyKey,
      },
      body: JSON.stringify({
        from: from.includes('<') ? from : `Atlas Tech Col <${from}>`,
        to: [to],
        subject: email.subject,
        html: email.html,
        text: email.text,
        ...(extra.replyTo ? { reply_to: extra.replyTo } : {}),
      }),
      signal: withTimeout(TIMEOUT_MS),
    });
    if (!res.ok) logFailure('resend', extra.idempotencyKey, await failureDetail(res));
    return res.ok;
  } catch (err) {
    logFailure('resend', extra.idempotencyKey, err instanceof Error ? err.name : 'error');
    return false;
  }
};

export const handleContact = async (req: Request, deps: ContactDeps): Promise<Response> => {
  if (req.method !== 'POST') return json(405, { error: 'Método no permitido.' });
  if (!(req.headers.get('content-type') ?? '').toLowerCase().startsWith('application/json')) {
    return json(415, { error: 'La solicitud debe ser JSON.' });
  }

  const origin = req.headers.get('origin');
  if (!origin || (origin !== new URL(req.url).origin && !allowedOrigins(deps.env).includes(origin))) {
    return json(403, { error: 'Origen no permitido.' });
  }

  // Tope real de bytes mientras se lee (no se confía en Content-Length); en caracteres, el mensaje se revisa después.
  const raw = await readLimited(req, MAX_BODY_CHARS * 4).catch(() => null);
  if (raw === null || raw.length > MAX_BODY_CHARS) return json(413, { error: 'El mensaje es demasiado grande.' });
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return json(400, { error: 'La solicitud no es JSON válido.' });
  }

  // Campo trampa: las personas no lo ven. Si viene lleno es un bot; se responde como si hubiera ido bien.
  if (body && typeof body === 'object' && typeof (body as Record<string, unknown>).website === 'string' && (body as Record<string, string>).website.trim()) {
    return json(200, { success: true, mensaje: 'Recibimos tu mensaje.', ticket_id: makeTicket() });
  }

  const now = deps.now();
  if (!deps.allow(clientIp(req), now) || !deps.allowGlobal('global', now)) {
    return json(429, { error: 'Demasiados mensajes en poco tiempo. Intenta de nuevo en unos minutos.' });
  }

  const result = validateContact(body);
  if (!result.ok) return json(422, { error: 'Revisa los campos del formulario.', detalles: result.issues });

  const ticket = makeTicket();
  const owner = deps.env.CONTACT_TO_EMAIL?.trim();
  const [saved, emailed] = await Promise.all([
    saveMessage(deps, result.data, ticket),
    owner ? sendEmail(deps, owner, ownerEmail(result.data, ticket), { replyTo: result.data.email, idempotencyKey: `contacto-${ticket}` }) : Promise.resolve(null),
  ]);

  if (saved === null && emailed === null) return json(503, { error: 'El formulario no está configurado todavía. Escríbenos por correo.' });
  // Si el servicio estaba configurado y ninguno funcionó, el mensaje se perdería: se avisa para que reintente.
  if (saved !== true && emailed !== true) return json(502, { error: 'No pudimos enviar tu mensaje en este momento. Intenta de nuevo o escríbenos por correo.' });

  // Confirmación al cliente: solo con un remitente propio (con el de pruebas Resend solo entrega al dueño de la
  // cuenta) y solo a un correo comprobado (el de su cuenta), para que nadie use el formulario contra un tercero.
  let confirmed = false;
  if (emailed === true && deps.env.CONTACT_FROM_EMAIL?.trim() && (await verifiedSenderEmail(req, deps)) === result.data.email) {
    confirmed = (await sendEmail(deps, result.data.email, clientEmail(result.data, ticket), { idempotencyKey: `confirmacion-${ticket}` })) === true;
  }

  return json(200, { success: true, mensaje: 'Recibimos tu mensaje. Te responderemos pronto.', ticket_id: ticket, confirmacion_enviada: confirmed });
};

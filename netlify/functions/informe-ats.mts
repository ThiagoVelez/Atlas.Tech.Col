/**
 * Envía por correo, con Brevo, el informe en PDF del Filtro ATS a quien lo pidió.
 *
 * Variables de entorno (Netlify → Site configuration → Environment variables):
 *   BREVO_API_KEY       Clave de API de Brevo (secreta: solo vive en Netlify).
 *   BREVO_SENDER_EMAIL  Remitente verificado en Brevo (por defecto atlastechcol@gmail.com).
 *
 * Sin BREVO_API_KEY responde 503 y la página usa el formulario de Netlify (envío manual).
 * Atlas Tech Col no guarda copia: el correo y el PDF solo pasan por aquí para entregarlos.
 */

const BREVO_URL = 'https://api.brevo.com/v3/smtp/email';
const MAX_PDF_BYTES = 1_000_000;
const MAX_BODY_CHARS = 1_500_000;
const EMAIL_RE = /^[^\s@<>"',;:()\\[\]]+@[^\s@<>"',;:()\\[\]]+\.[a-z]{2,}$/i;
const CODE_RE = /^ATS-[0-9A-F]{8}$/;

/* Límite de envíos (por instancia de la función): frena el abuso sin guardar datos en disco. */
const WINDOW_MS = 60 * 60 * 1000;
const PER_IP = 5;
const PER_EMAIL = 3;
const hits = new Map<string, number[]>();
const limited = (key: string, max: number) => {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= max) {
    hits.set(key, recent);
    return true;
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) hits.clear();
  return false;
};

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
  });

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const emailHtml = (code: string, total: number) => `<!doctype html><html lang="es"><body style="margin:0;background:#ffffff;font-family:Arial,Helvetica,sans-serif;color:#0a0a0a">
<div style="max-width:560px;margin:0 auto;padding:28px 20px">
  <p style="font-size:22px;font-weight:bold;margin:0 0 4px">Atlas<span style="color:#00d26a">Tech</span>Col</p>
  <div style="height:4px;width:48px;background:#00d26a;border-radius:2px;margin:0 0 24px"></div>
  <h1 style="font-size:20px;margin:0 0 12px">Tu informe del Filtro ATS</h1>
  <p style="font-size:15px;line-height:1.6;margin:0 0 12px">Hola, adjunto va el informe que pediste. Tu hoja de vida obtuvo <strong>${total}/100</strong>.</p>
  <p style="font-size:15px;line-height:1.6;margin:0 0 12px">En el PDF están todos los cálculos, las gráficas y las recomendaciones, en orden, para que tu hoja de vida pase mejor los filtros ATS.</p>
  <p style="font-size:13px;color:#525252;margin:0 0 24px">Código del informe: <strong style="font-family:monospace">${escapeHtml(code)}</strong></p>
  <p style="font-size:12px;line-height:1.6;color:#737373;margin:0;border-top:1px solid #e5e5e5;padding-top:16px">
    Recibes este correo porque lo pediste en atlastechcol.netlify.app y autorizaste el tratamiento de tu correo solo para enviártelo (Ley 1581 de 2012).
    No te escribiremos para nada más ni guardamos copia de este informe. Para ejercer tus derechos escribe a atlastechcol@gmail.com.
    Política de privacidad: https://atlastechcol.netlify.app/privacidad
  </p>
</div></body></html>`;

const emailText = (code: string, total: number) =>
  `Tu informe del Filtro ATS - Atlas Tech Col\n\nAdjunto va el informe que pediste. Tu hoja de vida obtuvo ${total}/100.\n` +
  `En el PDF están los cálculos, las gráficas y las recomendaciones para mejorarla.\n\nCódigo del informe: ${code}\n\n` +
  `Recibes este correo porque lo pediste en atlastechcol.netlify.app y autorizaste el tratamiento de tu correo solo para enviártelo (Ley 1581 de 2012). ` +
  `No guardamos copia de este informe. Derechos: atlastechcol@gmail.com · Política: https://atlastechcol.netlify.app/privacidad\n`;

export default async (req: Request) => {
  if (req.method !== 'POST') return json(405, { error: 'Método no permitido.' });

  // Solo desde el propio sitio.
  const origin = req.headers.get('origin');
  if (!origin || new URL(origin).host !== new URL(req.url).host) return json(403, { error: 'Origen no permitido.' });
  if (!(req.headers.get('content-type') ?? '').includes('application/json')) return json(415, { error: 'Formato no válido.' });

  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) return json(503, { error: 'Envío automático no configurado.', fallback: true });

  const raw = await req.text();
  if (raw.length > MAX_BODY_CHARS) return json(413, { error: 'El informe es demasiado grande.' });
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
  } catch {
    return json(400, { error: 'Solicitud no válida.' });
  }

  // Campo trampa: a los bots se les responde "bien" sin enviar nada.
  if (typeof body.botField === 'string' && body.botField !== '') return json(200, { ok: true });

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const code = typeof body.code === 'string' ? body.code : '';
  const total = typeof body.total === 'number' ? body.total : NaN;
  const pdfB64 = typeof body.pdf === 'string' ? body.pdf : '';
  if (body.consent !== true) return json(400, { error: 'Falta tu autorización de tratamiento de datos.' });
  if (!EMAIL_RE.test(email) || email.length > 120) return json(400, { error: 'Escribe un correo válido.' });
  if (!CODE_RE.test(code) || !Number.isInteger(total) || total < 0 || total > 100) return json(400, { error: 'Solicitud no válida.' });

  const pdf = Buffer.from(pdfB64, 'base64');
  if (pdf.length < 100 || pdf.length > MAX_PDF_BYTES || pdf.subarray(0, 5).toString('latin1') !== '%PDF-') return json(400, { error: 'El informe no es válido.' });

  const ip = req.headers.get('x-nf-client-connection-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'desconocida';
  if (limited(`ip:${ip}`, PER_IP) || limited(`email:${email}`, PER_EMAIL)) {
    return json(429, { error: 'Ya enviamos varios informes desde aquí. Intenta de nuevo en una hora o descarga el PDF.' });
  }

  const sender = process.env.BREVO_SENDER_EMAIL || 'atlastechcol@gmail.com';
  const brevo = await fetch(BREVO_URL, {
    method: 'POST',
    headers: { 'api-key': apiKey, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      sender: { name: 'Atlas Tech Col', email: sender },
      to: [{ email }],
      replyTo: { email: sender, name: 'Atlas Tech Col' },
      subject: `Tu informe del Filtro ATS (${total}/100) · ${code}`,
      htmlContent: emailHtml(code, total),
      textContent: emailText(code, total),
      attachment: [{ name: `informe-ats-${code}.pdf`, content: pdf.toString('base64') }],
      tags: ['informe-ats'],
    }),
    signal: AbortSignal.timeout(10_000),
  }).catch(() => null);

  if (!brevo || !brevo.ok) {
    // Se registra solo el estado: nunca el correo ni el informe.
    console.error('Brevo no aceptó el envío', brevo?.status ?? 'sin respuesta');
    return json(502, { error: 'No pudimos enviar el correo en este momento.', fallback: true });
  }
  return json(200, { ok: true });
};

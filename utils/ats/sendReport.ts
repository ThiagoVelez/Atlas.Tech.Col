/**
 * Envía la solicitud del informe ATS por el mismo sistema del formulario de contacto (Netlify Forms):
 * a Atlas Tech Col le llega un aviso con el correo de la persona y el PDF adjunto, y desde ahí se lo
 * reenvía. Solo viaja lo necesario: el correo, el código, el puntaje, la autorización y el informe
 * (que no incluye el CV, el nombre del archivo ni sus datos de contacto).
 */

import { PRIVACY_POLICY_VERSION } from '../../content/legal';
import { fetchOnce } from '../http';

export const ATS_FORM_NAME = 'informe-ats';
export const EMAIL_MAX = 120;

/** Días que Atlas Tech Col guarda la solicitud y el informe después de enviarlo. */
export const ATS_RETENTION_DAYS = 30;

/** Pausa entre dos envíos desde el mismo navegador (evita envíos repetidos o abusivos). */
const COOLDOWN_MS = 60_000;
const COOLDOWN_KEY = 'atlas:ats-ultimo-envio';

export const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= EMAIL_MAX;

/** Texto de la autorización que se guarda con la solicitud como prueba (Ley 1581 de 2012). */
const consentRecord = () =>
  `Sí. Autorizó tratar su correo y su informe ATS solo para enviárselo, según la política de privacidad vigente desde el ${PRIVACY_POLICY_VERSION}; se eliminan a más tardar ${ATS_RETENTION_DAYS} días después del envío (${new Date().toISOString()}).`;

export const secondsUntilNextSend = () => {
  try {
    const last = Number(sessionStorage.getItem(COOLDOWN_KEY) ?? 0);
    return Math.max(0, Math.ceil((last + COOLDOWN_MS - Date.now()) / 1000));
  } catch {
    return 0;
  }
};

export const sendATSReport = async (args: { email: string; code: string; total: number; pdf: Blob; botField: string }) => {
  const email = args.email.trim().toLowerCase();
  if (!isValidEmail(email)) throw new Error('Escribe un correo válido.');
  if (secondsUntilNextSend() > 0) throw new Error(`Espera ${secondsUntilNextSend()} segundos antes de enviar otra solicitud.`);

  const form = new FormData();
  form.append('form-name', ATS_FORM_NAME);
  form.append('bot-field', args.botField);
  form.append('reference', args.code);
  form.append('email', email);
  form.append('puntaje', `${args.total}/100`);
  form.append('autorizacion-datos', consentRecord());
  form.append('informe', new File([args.pdf], `informe-${args.code}.pdf`, { type: 'application/pdf' }));

  // Sin Content-Type: el navegador lo pone con el separador del formulario (multipart).
  const response = await fetchOnce('/', { method: 'POST', body: form });
  if (!response.ok) throw new Error('No pudimos enviar la solicitud en este momento. Descarga el PDF o intenta de nuevo en unos minutos.');
  try {
    sessionStorage.setItem(COOLDOWN_KEY, String(Date.now()));
  } catch {
    /* sin almacenamiento: no pasa nada */
  }
};

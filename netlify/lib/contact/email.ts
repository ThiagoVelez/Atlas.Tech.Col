/** Textos de los correos del formulario de contacto. Todo lo que escribe el visitante se escapa antes de ir en HTML. */
import type { ContactData } from './validate';

export const escapeHtml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

export type Email = { subject: string; html: string; text: string };

/** Correo para el dueño del sitio. Se responde directo al cliente (Reply-To). */
export const ownerEmail = (data: ContactData, ticket: string): Email => {
  const rows: Array<[string, string]> = [
    ['Referencia', ticket],
    ['Nombre', data.name],
    ['Correo', data.email],
    ['Teléfono', data.phone ?? 'No indicado'],
    ['Asunto', data.subject],
  ];
  const html =
    `<h2>Nuevo mensaje desde el formulario de contacto</h2>` +
    `<table cellpadding="4">${rows.map(([k, v]) => `<tr><td><strong>${k}</strong></td><td>${escapeHtml(v)}</td></tr>`).join('')}</table>` +
    `<h3>Mensaje</h3><p style="white-space:pre-wrap">${escapeHtml(data.message)}</p>`;
  const text = `${rows.map(([k, v]) => `${k}: ${v}`).join('\n')}\n\nMensaje:\n${data.message}`;
  return { subject: `[Contacto ${ticket}] ${data.subject}`, html, text };
};

/** Confirmación breve para el cliente. */
export const clientEmail = (data: ContactData, ticket: string): Email => ({
  subject: `Recibimos tu mensaje (${ticket})`,
  html:
    `<p>Hola ${escapeHtml(data.name)},</p>` +
    `<p>Recibimos tu mensaje sobre "${escapeHtml(data.subject)}". Te responderemos lo antes posible.</p>` +
    `<p>Tu código de referencia es <strong>${ticket}</strong>.</p><p>Atlas Tech Col</p>`,
  text: `Hola ${data.name},\n\nRecibimos tu mensaje sobre "${data.subject}". Te responderemos lo antes posible.\nTu código de referencia es ${ticket}.\n\nAtlas Tech Col`,
});

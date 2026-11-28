/**
 * Borrador que una herramienta deja para el formulario de contacto (p. ej. el cotizador).
 * Se guarda en sessionStorage, no en la URL, para que el contenido no quede en el historial
 * ni en los registros del servidor. Se lee una sola vez.
 */
const KEY = 'atlas:contact-draft';

export type ContactDraft = { subject: string; message: string };

export const saveContactDraft = (draft: ContactDraft) => {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(draft));
  } catch {
    /* almacenamiento no disponible: el formulario simplemente queda vacío */
  }
};

export const takeContactDraft = (): ContactDraft | null => {
  try {
    const raw = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    if (!raw) return null;
    const d = JSON.parse(raw);
    return typeof d?.subject === 'string' && typeof d?.message === 'string' ? { subject: d.subject, message: d.message.slice(0, 2900) } : null;
  } catch {
    return null;
  }
};

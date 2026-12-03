/**
 * Borrador que una herramienta deja para el formulario de contacto (p. ej. el cotizador).
 * Se guarda en sessionStorage, no en la URL, para que el contenido no quede en el historial
 * ni en los registros del servidor. Se lee una sola vez.
 */
const KEY = 'atlas:contact-draft';

/** notice: aviso que se muestra sobre el formulario (p. ej. "Tu resumen del cotizador ya está en el mensaje"). */
export type ContactDraft = { subject: string; message: string; notice?: string };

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
    if (typeof d?.subject !== 'string' || typeof d?.message !== 'string') return null;
    return {
      subject: d.subject.slice(0, 120),
      message: d.message.slice(0, 2900),
      notice: typeof d.notice === 'string' ? d.notice.slice(0, 200) : undefined,
    };
  } catch {
    return null;
  }
};

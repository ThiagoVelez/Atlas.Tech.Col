/** Revisa lo que manda el navegador antes de reenviarlo al modelo. */
export type ChatMessage = { role: 'user' | 'assistant'; content: string };

export const MAX_MESSAGES = 20;
export const MAX_CHARS = 4000;

// Ambos lados declaran los dos campos: el proyecto no usa modo estricto y así se pueden leer sin estrecharlos.
type Result = { ok: true; messages: ChatMessage[]; error?: undefined } | { ok: false; error: string; messages?: undefined };

const fail = (error: string): Result => ({ ok: false, error });

export const validateBody = (raw: unknown): Result => {
  if (!raw || typeof raw !== 'object' || !Array.isArray((raw as { messages?: unknown }).messages)) {
    return fail('La solicitud no tiene el formato esperado.');
  }
  const messages: ChatMessage[] = [];
  for (const item of (raw as { messages: unknown[] }).messages) {
    if (!item || typeof item !== 'object') return fail('La solicitud no tiene el formato esperado.');
    const { role, content } = item as { role?: unknown; content?: unknown };
    // El rol system solo lo pone el servidor: el del navegador se descarta.
    if (role === 'system') continue;
    if ((role !== 'user' && role !== 'assistant') || typeof content !== 'string') {
      return fail('La solicitud no tiene el formato esperado.');
    }
    if (content.length > MAX_CHARS) return fail(`Cada mensaje puede tener hasta ${MAX_CHARS} caracteres.`);
    if (role === 'user' && !content.trim()) return fail('Escribe un mensaje antes de enviarlo.');
    messages.push({ role, content });
  }
  const recent = messages.slice(-MAX_MESSAGES);
  if (!recent.length || recent[recent.length - 1].role !== 'user') {
    return fail('Escribe un mensaje antes de enviarlo.');
  }
  return { ok: true, messages: recent };
};

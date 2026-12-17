/** Revisa lo que manda el navegador antes de reenviarlo al modelo. */
import { DEFAULT_LEVEL, isLevel, type IALevel } from './levels';
export type ChatMessage = { role: 'user' | 'assistant'; content: string };

export const MAX_MESSAGES = 20;
/** Tope de lo que escribe el visitante. */
export const MAX_CHARS = 4000;
/** Las respuestas de la IA pueden ser más largas: se recortan, nunca se rechazan. */
export const MAX_ASSISTANT_CHARS = 12_000;

// Ambos lados declaran los dos campos: el proyecto no usa modo estricto y así se pueden leer sin estrecharlos.
type Result =
  | { ok: true; messages: ChatMessage[]; search: boolean; level?: IALevel; error?: undefined }
  | { ok: false; error: string; messages?: undefined; search?: undefined; level?: undefined };

const fail = (error: string): Result => ({ ok: false, error });

export const validateBody = (raw: unknown): Result => {
  if (!raw || typeof raw !== 'object' || !Array.isArray((raw as { messages?: unknown }).messages)) {
    return fail('La solicitud no tiene el formato esperado.');
  }
  const messages: ChatMessage[] = [];
  // Solo cuentan los últimos mensajes: lo anterior no se envía al modelo, así que no se valida.
  for (const item of (raw as { messages: unknown[] }).messages.slice(-MAX_MESSAGES)) {
    if (!item || typeof item !== 'object') return fail('La solicitud no tiene el formato esperado.');
    const { role, content } = item as { role?: unknown; content?: unknown };
    // El rol system solo lo pone el servidor: el del navegador se descarta.
    if (role === 'system') continue;
    if ((role !== 'user' && role !== 'assistant') || typeof content !== 'string') {
      return fail('La solicitud no tiene el formato esperado.');
    }
    if (role === 'user') {
      if (content.length > MAX_CHARS) return fail(`Cada mensaje puede tener hasta ${MAX_CHARS} caracteres.`);
      if (!content.trim()) return fail('Escribe un mensaje antes de enviarlo.');
      messages.push({ role, content });
    } else {
      messages.push({ role, content: content.slice(0, MAX_ASSISTANT_CHARS) });
    }
  }
  if (!messages.length || messages[messages.length - 1].role !== 'user') {
    return fail('Escribe un mensaje antes de enviarlo.');
  }
  // Búsqueda en internet: solo con true exacto (el servidor decide además si la ruta la permite).
  // Nivel de intensidad: uno de los conocidos; cualquier otro valor cuenta como Medio.
  const level = (raw as { level?: unknown }).level;
  return { ok: true, messages, search: (raw as { search?: unknown }).search === true, level: isLevel(level) ? level : DEFAULT_LEVEL };
};

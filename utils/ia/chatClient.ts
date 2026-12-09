/**
 * Cliente del chat: envía la conversación a /api/chat y entrega los eventos a medida que llegan.
 * Usa fetch normal (no fetchOnce): una respuesta de la IA puede tardar más de 15 s y cada envío es único.
 */
import type { ChatEvent } from '../../netlify/lib/ia/stream';
import type { ChatMessage } from '../../netlify/lib/ia/validate';

export type { ChatEvent, ChatMessage };

type Options = { signal?: AbortSignal; onEvent: (event: ChatEvent) => void; fetchImpl?: typeof fetch };

const MAX_MESSAGES = 20;
const MAX_JSON_CHARS = 60_000;

/** Lo que se envía: los últimos 20 mensajes y, si pesan demasiado, sin los más antiguos. */
export const trimHistory = (messages: ChatMessage[]): ChatMessage[] => {
  let recent = messages.slice(-MAX_MESSAGES);
  while (recent.length > 1 && JSON.stringify({ messages: recent }).length > MAX_JSON_CHARS) recent = recent.slice(1);
  return recent;
};

const UNAVAILABLE = 'La IA no está disponible en este momento.';
const OFFLINE = 'No hay conexión con la IA. Revisa tu internet e intenta de nuevo.';
const CUT = 'La respuesta se cortó. Intenta de nuevo.';

const isEvent = (value: unknown): value is ChatEvent =>
  !!value && typeof value === 'object' && ['reasoning', 'content', 'error', 'done'].includes((value as { type?: string }).type ?? '');

export const streamChat = (messages: ChatMessage[], options: Options): Promise<void> =>
  streamAI('/api/chat', { messages: trimHistory(messages) }, options);

/** Envía `body` a una ruta de IA del sitio (/api/chat, /api/ats-ia) y entrega los eventos a medida que llegan. */
export const streamAI = async (endpoint: string, body: unknown, { signal, onEvent, fetchImpl = fetch }: Options): Promise<void> => {
  let finished = false;
  const emit = (event: ChatEvent) => {
    if (finished) return;
    if (event.type === 'done') finished = true;
    onEvent(event);
  };

  let res: Response;
  try {
    res = await fetchImpl(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal,
    });
  } catch {
    if (!signal?.aborted) emit({ type: 'error', message: OFFLINE });
    return emit({ type: 'done' });
  }

  if (!res.ok || !res.body) {
    let message = UNAVAILABLE;
    try {
      const data = (await res.json()) as { error?: unknown };
      if (typeof data.error === 'string' && data.error) message = data.error;
    } catch {
      /* la respuesta no era JSON: se usa el mensaje propio */
    }
    emit({ type: 'error', message });
    return emit({ type: 'done' });
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  const handleLine = (line: string) => {
    if (!line.trim()) return;
    try {
      const parsed: unknown = JSON.parse(line);
      if (isEvent(parsed)) emit(parsed);
    } catch {
      /* línea rota: se ignora */
    }
  };

  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let newline: number;
      while ((newline = buffer.indexOf('\n')) !== -1) {
        handleLine(buffer.slice(0, newline));
        buffer = buffer.slice(newline + 1);
      }
    }
    handleLine(buffer + decoder.decode());
  } catch {
    if (!signal?.aborted) emit({ type: 'error', message: CUT });
  }
  if (!finished && !signal?.aborted) emit({ type: 'error', message: CUT });
  emit({ type: 'done' });
};

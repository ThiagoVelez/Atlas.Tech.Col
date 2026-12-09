/**
 * Traduce el stream SSE de la API de OpenAI (OpenRouter, Ollama, vLLM…) a eventos propios en NDJSON,
 * una línea JSON por evento. Así la página no depende del formato de ningún proveedor.
 */
export type ChatEvent =
  | { type: 'reasoning' }
  | { type: 'content'; text: string }
  | { type: 'error'; message: string }
  | { type: 'done' };

export const MODEL_ERROR_MESSAGE = 'El modelo tuvo un problema. Intenta de nuevo.';

const encoder = new TextEncoder();
export const encodeEvent = (event: ChatEvent): Uint8Array => encoder.encode(JSON.stringify(event) + '\n');

type Delta = { content?: unknown; reasoning?: unknown; reasoning_details?: unknown };

const hasReasoning = (delta: Delta) =>
  (typeof delta.reasoning === 'string' && delta.reasoning.length > 0) ||
  (Array.isArray(delta.reasoning_details) && delta.reasoning_details.length > 0);

export const translateStream = (upstream: ReadableStream<Uint8Array>): ReadableStream<Uint8Array> => {
  const decoder = new TextDecoder();
  let buffer = '';
  let inReasoning = false;
  let finished = false;

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      const emit = (event: ChatEvent) => {
        if (finished) return;
        if (event.type === 'done') finished = true;
        controller.enqueue(encodeEvent(event));
      };

      const handleLine = (rawLine: string) => {
        const line = rawLine.replace(/\r$/, '');
        // Líneas vacías y comentarios SSE (": OPENROUTER PROCESSING") no llevan datos.
        if (!line.startsWith('data:')) return;
        const data = line.slice(5).trim();
        if (!data) return;
        if (data === '[DONE]') return emit({ type: 'done' });
        let parsed: { error?: unknown; choices?: { delta?: Delta }[] };
        try {
          parsed = JSON.parse(data);
        } catch {
          return;
        }
        if (parsed.error) {
          emit({ type: 'error', message: MODEL_ERROR_MESSAGE });
          return emit({ type: 'done' });
        }
        const delta = parsed.choices?.[0]?.delta;
        if (!delta) return;
        if (hasReasoning(delta)) {
          if (!inReasoning) emit({ type: 'reasoning' });
          inReasoning = true;
        }
        if (typeof delta.content === 'string' && delta.content.length > 0) {
          inReasoning = false;
          emit({ type: 'content', text: delta.content });
        }
      };

      const reader = upstream.getReader();
      try {
        while (!finished) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          let newline: number;
          while ((newline = buffer.indexOf('\n')) !== -1) {
            handleLine(buffer.slice(0, newline));
            buffer = buffer.slice(newline + 1);
          }
        }
        buffer += decoder.decode();
        if (buffer) handleLine(buffer);
      } catch {
        emit({ type: 'error', message: MODEL_ERROR_MESSAGE });
      } finally {
        emit({ type: 'done' });
        reader.cancel().catch(() => {});
        controller.close();
      }
    },
  });
};

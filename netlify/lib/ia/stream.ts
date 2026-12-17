/**
 * Traduce el stream SSE de la API de OpenAI (OpenRouter, Ollama, vLLM…) a eventos propios en NDJSON,
 * una línea JSON por evento. Así la página no depende del formato de ningún proveedor.
 */
export type ChatEvent =
  | { type: 'reasoning' }
  | { type: 'content'; text: string }
  | { type: 'error'; message: string }
  /** Fuentes de la búsqueda en internet; llega antes del texto. */
  | { type: 'sources'; provider: 'tavily' | 'wikipedia' | 'none'; items: { title: string; url: string }[] }
  | { type: 'usage'; usage: UsageSnapshot }
  | { type: 'done' };

export const MODEL_ERROR_MESSAGE = 'El modelo tuvo un problema. Intenta de nuevo.';
export const TIMEOUT_MESSAGE = 'La IA tardó demasiado en responder. Intenta de nuevo o pide una respuesta más corta.';
export const EMPTY_MESSAGE = 'La IA no dio una respuesta. Intenta de nuevo.';
export const LENGTH_NOTICE = '\n\n(La respuesta se cortó por ser muy larga. Escribe "continúa" para seguir.)';

import type { UsageSnapshot } from './tokenQuota';
import { estimateTokens } from './tokenQuota';

const encoder = new TextEncoder();
export const encodeEvent = (event: ChatEvent): Uint8Array => encoder.encode(JSON.stringify(event) + '\n');

type Delta = { content?: unknown; reasoning?: unknown; reasoning_details?: unknown };
type Chunk = { error?: unknown; usage?: { total_tokens?: unknown }; choices?: { delta?: Delta; finish_reason?: unknown }[] };

type Options = {
  /** true si la lectura falló porque se agotó el tiempo (para dar el mensaje correcto). */
  isTimedOut?: () => boolean;
  /** Se llama si el visitante corta la respuesta, para cancelar también la llamada al proveedor. */
  onCancel?: () => void;
  /** Caracteres de lo enviado al modelo, para estimar los tokens si el proveedor no los informa. */
  promptChars?: number;
  /**
   * Al terminar, con los tokens gastados (los que informa el proveedor o una estimación). Lo que devuelva
   * sale como evento antes de 'done' (el uso actualizado para el contador de la página).
   */
  onUsage?: (tokens: number) => Promise<ChatEvent | null>;
};

const hasReasoning = (delta: Delta) =>
  (typeof delta.reasoning === 'string' && delta.reasoning.length > 0) ||
  (Array.isArray(delta.reasoning_details) && delta.reasoning_details.length > 0);

export const translateStream = (upstream: ReadableStream<Uint8Array>, options: Options = {}): ReadableStream<Uint8Array> => {
  const reader = upstream.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let inReasoning = false;
  let sentContent = false;
  let sentError = false;
  let cutByLength = false;
  let finished = false;
  let cancelled = false;
  let doneSeen = false;
  let reportedTokens = 0;
  let outputChars = 0;
  let usageSent = false;
  const tokensUsed = () => reportedTokens || estimateTokens((options.promptChars ?? 0) + outputChars);
  const reportUsage = async (): Promise<ChatEvent | null> => {
    if (usageSent || !options.onUsage) return null;
    usageSent = true;
    return options.onUsage(tokensUsed()).catch(() => null);
  };

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      const emit = (event: ChatEvent) => {
        if (finished || cancelled) return;
        if (event.type === 'content') sentContent = true;
        if (event.type === 'error') sentError = true;
        controller.enqueue(encodeEvent(event));
      };
      const finish = () => {
        if (finished || cancelled) return;
        if (cutByLength && sentContent) emit({ type: 'content', text: LENGTH_NOTICE });
        if (!sentContent && !sentError) emit({ type: 'error', message: EMPTY_MESSAGE });
        emit({ type: 'done' });
        finished = true;
      };

      const handleLine = (rawLine: string) => {
        const line = rawLine.replace(/\r$/, '');
        // Líneas vacías y comentarios SSE (": OPENROUTER PROCESSING") no llevan datos.
        if (!line.startsWith('data:')) return;
        const data = line.slice(5).trim();
        if (!data) return;
        if (data === '[DONE]') {
          doneSeen = true;
          return;
        }
        let parsed: Chunk;
        try {
          parsed = JSON.parse(data);
        } catch {
          return;
        }
        if (parsed.error) {
          emit({ type: 'error', message: MODEL_ERROR_MESSAGE });
          doneSeen = true;
          return;
        }
        const total = Number(parsed.usage?.total_tokens);
        if (Number.isFinite(total) && total > 0) reportedTokens = total;
        const choice = parsed.choices?.[0];
        if (choice?.finish_reason === 'length') cutByLength = true;
        const delta = choice?.delta;
        if (!delta) return;
        if (hasReasoning(delta)) {
          if (!inReasoning) emit({ type: 'reasoning' });
          inReasoning = true;
        }
        if (typeof delta.content === 'string' && delta.content.length > 0) {
          inReasoning = false;
          outputChars += delta.content.length;
          emit({ type: 'content', text: delta.content });
        }
      };

      try {
        while (!finished && !cancelled && !doneSeen) {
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
        if (!cancelled) emit({ type: 'error', message: options.isTimedOut?.() ? TIMEOUT_MESSAGE : MODEL_ERROR_MESSAGE });
      }
      if (cancelled) return;
      // Se cuentan los tokens también si hubo error a mitad: lo que el modelo ya generó sí se gastó.
      if (outputChars > 0 || reportedTokens > 0) {
        const usage = await reportUsage();
        if (usage) emit(usage);
      }
      finish();
      reader.cancel().catch(() => {});
      controller.close();
    },
    cancel(reason) {
      // El visitante cortó (botón Detener o cerró la página): se deja de leer y se avisa al manejador.
      cancelled = true;
      // Lo que el modelo alcanzó a generar se cuenta igual.
      if (outputChars > 0 || reportedTokens > 0) void reportUsage();
      options.onCancel?.();
      return reader.cancel(reason).catch(() => {});
    },
  });
};

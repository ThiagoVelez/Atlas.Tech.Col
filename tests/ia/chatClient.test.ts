import { describe, expect, test, vi } from 'vitest';
import type { ChatEvent } from '../../netlify/lib/ia/stream';
import { streamChat, trimHistory } from '../../utils/ia/chatClient';

const msgs = [{ role: 'user' as const, content: 'hola' }];
const ndjson = (parts: string[], status = 200) =>
  new Response(new Blob(parts).stream(), { status, headers: { 'Content-Type': 'application/x-ndjson' } });

const collect = async (fetchImpl: typeof fetch, signal?: AbortSignal) => {
  const events: ChatEvent[] = [];
  await streamChat(msgs, { onEvent: (e) => events.push(e), fetchImpl, signal });
  return events;
};

describe('streamChat', () => {
  test('envía la conversación por POST JSON a /api/chat', async () => {
    const fetchImpl = vi.fn(async () => ndjson(['{"type":"done"}\n']));
    await collect(fetchImpl as unknown as typeof fetch);
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('/api/chat');
    expect(init.method).toBe('POST');
    expect((init.headers as Record<string, string>)['Content-Type']).toBe('application/json');
    expect(JSON.parse(init.body as string)).toEqual({ messages: msgs });
  });

  test('lee eventos aunque una línea llegue partida', async () => {
    const events = await collect(async () => ndjson(['{"type":"content","text":"Ho"}\n{"type":"content","te', 'xt":"la"}\n{"type":"done"}\n']));
    expect(events).toEqual([{ type: 'content', text: 'Ho' }, { type: 'content', text: 'la' }, { type: 'done' }]);
  });

  test('muestra el mensaje del servidor cuando responde con error JSON', async () => {
    const events = await collect(async () => new Response('{"error":"Vas muy rápido."}', { status: 429 }));
    expect(events).toEqual([{ type: 'error', message: 'Vas muy rápido.' }, { type: 'done' }]);
  });

  test('da un mensaje propio si la respuesta no es JSON', async () => {
    const events = await collect(async () => new Response('<html>404</html>', { status: 404 }));
    expect(events[0]).toEqual({ type: 'error', message: 'La IA no está disponible en este momento.' });
  });

  test('da un mensaje propio si no hay conexión', async () => {
    const events = await collect(async () => Promise.reject(new TypeError('Failed to fetch')));
    expect(events).toEqual([{ type: 'error', message: 'No hay conexión con la IA. Revisa tu internet e intenta de nuevo.' }, { type: 'done' }]);
  });

  test('si se detiene, termina sin error', async () => {
    const controller = new AbortController();
    controller.abort();
    const events = await collect(async () => Promise.reject(new DOMException('aborted', 'AbortError')), controller.signal);
    expect(events).toEqual([{ type: 'done' }]);
  });

  test('si el stream se corta sin done, avisa y termina', async () => {
    const events = await collect(async () => ndjson(['{"type":"content","text":"Ho"}\n']));
    expect(events.at(-1)).toEqual({ type: 'done' });
  });
});

describe('trimHistory', () => {
  test('envía solo los últimos 20 mensajes', () => {
    const many = Array.from({ length: 30 }, (_, i) => ({ role: (i % 2 ? 'assistant' : 'user') as 'user' | 'assistant', content: `m${i}` }));
    const trimmed = trimHistory(many);
    expect(trimmed).toHaveLength(20);
    expect(trimmed.at(-1)?.content).toBe('m29');
  });

  test('quita los más antiguos si la conversación pesa más de 60 KB', () => {
    const heavy = Array.from({ length: 20 }, (_, i) => ({ role: (i % 2 ? 'assistant' : 'user') as 'user' | 'assistant', content: 'x'.repeat(10_000) + i }));
    const trimmed = trimHistory(heavy);
    expect(JSON.stringify({ messages: trimmed }).length).toBeLessThanOrEqual(60_000);
    expect(trimmed.at(-1)?.content).toBe(heavy.at(-1)?.content);
  });
});

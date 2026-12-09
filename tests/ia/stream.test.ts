import { describe, expect, test, vi } from 'vitest';
import { EMPTY_MESSAGE, LENGTH_NOTICE, TIMEOUT_MESSAGE, translateStream } from '../../netlify/lib/ia/stream';
import { readEvents, streamFrom } from './helpers';

const run = (chunks: string[]) => readEvents(translateStream(streamFrom(chunks)));

describe('translateStream', () => {
  test('traduce el contenido y termina con done', async () => {
    expect(
      await run([
        'data: {"choices":[{"delta":{"content":"Hola"}}]}\n\n',
        'data: {"choices":[{"delta":{"content":" mundo"}}]}\n\ndata: [DONE]\n\n',
      ]),
    ).toEqual([{ type: 'content', text: 'Hola' }, { type: 'content', text: ' mundo' }, { type: 'done' }]);
  });

  test('une líneas partidas entre trozos e ignora comentarios', async () => {
    expect(
      await run([': OPENROUTER PROCESSING\n\ndata: {"choices":[{"delta":{"con', 'tent":"Hola"}}]}\n\ndata: [DONE]\n\n']),
    ).toEqual([{ type: 'content', text: 'Hola' }, { type: 'done' }]);
  });

  test('emite un solo evento de razonamiento por tramo', async () => {
    expect(
      await run([
        'data: {"choices":[{"delta":{"reasoning":"a"}}]}\n\n',
        'data: {"choices":[{"delta":{"reasoning":"b"}}]}\n\n',
        'data: {"choices":[{"delta":{"content":"Listo"}}]}\n\ndata: [DONE]\n\n',
      ]),
    ).toEqual([{ type: 'reasoning' }, { type: 'content', text: 'Listo' }, { type: 'done' }]);
  });

  test('traduce un error dentro del stream sin reenviar su detalle', async () => {
    const events = await run(['data: {"error":{"message":"detalle-interno"}}\n\n']);
    expect(events[0].type).toBe('error');
    expect(JSON.stringify(events)).not.toContain('detalle-interno');
    expect(events.at(-1)).toEqual({ type: 'done' });
  });

  test('termina con done aunque falte [DONE]', async () => {
    expect((await run(['data: {"choices":[{"delta":{"content":"x"}}]}\n\n'])).at(-1)).toEqual({ type: 'done' });
  });

  test('emite done una sola vez', async () => {
    const events = await run(['data: [DONE]\n\n', 'data: [DONE]\n\n']);
    expect(events.filter((e) => e.type === 'done')).toHaveLength(1);
  });

  test('acepta saltos de línea de Windows', async () => {
    expect(await run(['data: {"choices":[{"delta":{"content":"a"}}]}\r\n\r\ndata: [DONE]\r\n\r\n'])).toEqual([
      { type: 'content', text: 'a' },
      { type: 'done' },
    ]);
  });
});

describe('translateStream: cortes, tiempo y respuestas vacías', () => {
  test('si el visitante corta la respuesta, deja de leer al proveedor', async () => {
    const cancel = vi.fn();
    const upstream = new ReadableStream<Uint8Array>({ pull() {}, cancel });
    await translateStream(upstream).cancel();
    expect(cancel).toHaveBeenCalled();
  });

  test('tiempo agotado a mitad de la respuesta → mensaje de tiempo', async () => {
    const encoder = new TextEncoder();
    // Primero llega un trozo y en la siguiente lectura se corta (como cuando el reloj aborta la llamada).
    let reads = 0;
    const upstream = new ReadableStream<Uint8Array>({
      pull(c) {
        if (reads++ === 0) c.enqueue(encoder.encode('data: {"choices":[{"delta":{"content":"Ho"}}]}\n\n'));
        else c.error(new DOMException('aborted', 'AbortError'));
      },
    });
    expect(await readEvents(translateStream(upstream, { isTimedOut: () => true }))).toEqual([
      { type: 'content', text: 'Ho' },
      { type: 'error', message: TIMEOUT_MESSAGE },
      { type: 'done' },
    ]);
  });

  test('si la IA no escribe nada, avisa en vez de quedar en blanco', async () => {
    expect(await run(['data: {"choices":[{"delta":{"reasoning":"a"}}]}\n\ndata: [DONE]\n\n'])).toEqual([
      { type: 'reasoning' },
      { type: 'error', message: EMPTY_MESSAGE },
      { type: 'done' },
    ]);
  });

  test('si la respuesta se corta por largo, lo dice al final', async () => {
    const events = await run([
      'data: {"choices":[{"delta":{"content":"Hola"}}]}\n\n',
      'data: {"choices":[{"delta":{},"finish_reason":"length"}]}\n\ndata: [DONE]\n\n',
    ]);
    expect(events).toEqual([{ type: 'content', text: 'Hola' }, { type: 'content', text: LENGTH_NOTICE }, { type: 'done' }]);
  });
});

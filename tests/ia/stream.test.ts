import { describe, expect, test } from 'vitest';
import { translateStream } from '../../netlify/lib/ia/stream';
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

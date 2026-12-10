import { describe, expect, test, vi } from 'vitest';
import { requestNeonDrawing } from '../../utils/neon/aiClient';
import { emptyDesign } from '../../utils/neon/colors';

const ndjson = (events: object[]) =>
  new Response(events.map((e) => JSON.stringify(e)).join('\n') + '\n', { status: 200, headers: { 'Content-Type': 'application/x-ndjson' } });

const drawing = JSON.stringify({ trazos: [{ c: 'rojo', p: [10, 10, 90, 10] }], textos: [] });

describe('requestNeonDrawing', () => {
  test('arma el diseño con la respuesta de la IA, que llega en trozos', async () => {
    const fetchImpl = vi.fn(async () => ndjson([{ type: 'content', text: drawing.slice(0, 20) }, { type: 'content', text: drawing.slice(20) }, { type: 'done' }]));
    const base = { ...emptyDesign('negra'), widthCm: 100, heightCm: 50 };
    const r = await requestNeonDrawing('un hotdog', base, false, { fetchImpl });
    expect(r.ok).toBe(true);
    expect(r.design!.wallId).toBe('negra');
    expect(r.design!.strokes).toHaveLength(1);
    const body = JSON.parse((fetchImpl.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect((fetchImpl.mock.calls[0] as unknown as [string])[0]).toBe('/api/neon-ia');
    expect(body).toEqual({ prompt: 'un hotdog' });
  });
  test('al modificar, envía el diseño actual en el formato de la IA', async () => {
    const fetchImpl = vi.fn(async () => ndjson([{ type: 'content', text: drawing }, { type: 'done' }]));
    const base = { ...emptyDesign(), widthCm: 100, heightCm: 50, strokes: [{ id: 'a', color: 'azul' as const, points: [[0, 25], [100, 25]] as [number, number][] }] };
    await requestNeonDrawing('más grande', base, true, { fetchImpl });
    const body = JSON.parse((fetchImpl.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(body.current).toEqual({ trazos: [{ c: 'azul', p: [0, 50, 100, 50] }], textos: [], iconos: [] });
  });
  test('errores del servidor llegan como mensaje', async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ error: 'Vas muy rápido.' }), { status: 429 }));
    const r = await requestNeonDrawing('un hotdog', emptyDesign(), false, { fetchImpl });
    expect(r).toEqual({ ok: false, error: 'Vas muy rápido.' });
  });
  test('una respuesta que no es dibujo da un error amable', async () => {
    const fetchImpl = vi.fn(async () => ndjson([{ type: 'content', text: 'No puedo.' }, { type: 'done' }]));
    const r = await requestNeonDrawing('hola', emptyDesign(), false, { fetchImpl });
    expect(r.ok).toBe(false);
    expect(r.error).toMatch(/dibujo válido/);
  });
  test('un evento de error del modelo se informa', async () => {
    const fetchImpl = vi.fn(async () => ndjson([{ type: 'error', message: 'La IA tardó demasiado.' }, { type: 'done' }]));
    expect(await requestNeonDrawing('hotdog', emptyDesign(), false, { fetchImpl })).toEqual({ ok: false, error: 'La IA tardó demasiado.' });
  });
});

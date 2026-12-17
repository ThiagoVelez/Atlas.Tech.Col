import { describe, expect, test, vi } from 'vitest';
import { handleChat, type ChatDeps } from '../../netlify/lib/ia/handler';
import { NEON_ROUTE, NEON_SYSTEM_PROMPT, validateNeonBody } from '../../netlify/lib/ia/neon';
import { designToDraft, draftToDesign, parseAINeon } from '../../netlify/lib/ia/neonSchema';
import { NEON_COLORS, emptyDesign } from '../../utils/neon/colors';
import { textToPaths } from '../../utils/neon/font';
import { streamFrom } from './helpers';

const wire = {
  trazos: [{ c: 'rojo', p: [10, 10, 50, 20, 90, 10] }],
  textos: [{ t: 'PERRO CALIENTE', x: 10, y: 70, h: 12, c: 'amarillo', e: 'recta' }],
};

describe('parseAINeon', () => {
  test('JSON válido', () => {
    const r = parseAINeon(JSON.stringify(wire));
    expect(r.ok).toBe(true);
    expect(r.ok && r.draft.strokes[0]).toEqual({ color: 'rojo', points: [[10, 10], [50, 20], [90, 10]] });
    expect(r.ok && r.draft.texts[0]).toEqual({ content: 'PERRO CALIENTE', x: 10, y: 70, h: 12, color: 'amarillo', style: 'recta' });
  });
  test('JSON dentro de un bloque ```json', () => {
    expect(parseAINeon('Aquí está:\n```json\n' + JSON.stringify(wire) + '\n```').ok).toBe(true);
  });
  test('texto que no es JSON', () => {
    const r = parseAINeon('hola');
    expect(r.ok).toBe(false);
    expect(!r.ok && r.error).toBe('La IA no devolvió un dibujo válido. Intenta describirlo de otra forma.');
  });
  test('colores inventados y trazos de un punto se descartan', () => {
    const r = parseAINeon(JSON.stringify({ trazos: [{ c: 'fucsia', p: [1, 1, 2, 2] }, { c: 'rojo', p: [5, 5] }, { c: 'azul', p: [1, 1, 9, 9] }] }));
    expect(r.ok && r.draft.strokes).toEqual([{ color: 'azul', points: [[1, 1], [9, 9]] }]);
  });
  test('coordenadas fuera de rango se recortan a 0–100', () => {
    const r = parseAINeon(JSON.stringify({ trazos: [{ c: 'rojo', p: [150, -20, 50, 50] }] }));
    expect(r.ok && r.draft.strokes[0].points).toEqual([[100, 0], [50, 50]]);
  });
  test('límites de cantidad y de largo', () => {
    const many = Array.from({ length: 100 }, () => ({ c: 'rojo', p: [0, 0, 1, 1] }));
    const r = parseAINeon(JSON.stringify({ trazos: many, textos: [{ t: 'x'.repeat(80), x: 0, y: 0, h: 10, c: 'rojo', e: 'recta' }] }));
    expect(r.ok && r.draft.strokes.length).toBe(40);
    expect(r.ok && r.draft.texts[0].content.length).toBe(40);
  });
  test('vacío: no hay dibujo', () => {
    expect(parseAINeon('{"trazos":[],"textos":[]}').ok).toBe(false);
  });
});

describe('borrador ↔ diseño', () => {
  test('draftToDesign escala de 0–100 a centímetros y conserva pared y ancho', () => {
    const r = parseAINeon(JSON.stringify(wire));
    if (!r.ok) throw new Error('debía ser válido');
    const base = { ...emptyDesign('negra'), widthCm: 100, heightCm: 50 };
    const d = draftToDesign(r.draft, base);
    expect(d.wallId).toBe('negra');
    expect(d.widthCm).toBe(100);
    expect(d.strokes[0].points[0]).toEqual([10, 5]);
    expect(d.strokes[0].points[d.strokes[0].points.length - 1]).toEqual([90, 5]);
    expect(d.texts[0]).toMatchObject({ content: 'PERRO CALIENTE', x: 10, y: 35, sizeCm: 6, color: 'amarillo' });
  });
  test('designToDraft vuelve a 0–100 con pocos puntos', () => {
    const base = { ...emptyDesign(), widthCm: 100, heightCm: 50 };
    const line = Array.from({ length: 200 }, (_, i) => [i / 2, 25] as [number, number]);
    const draft = designToDraft({ ...base, strokes: [{ id: 'a', color: 'verde', points: line }] });
    expect(draft.strokes[0].points).toEqual([[0, 50], [100, 50]]);
  });
});

describe('validateNeonBody', () => {
  test('pedido válido: un mensaje armado en el servidor', () => {
    const r = validateNeonBody({ prompt: '  un hotdog con mostaza  ' });
    expect(r.ok).toBe(true);
    expect(r.messages).toHaveLength(1);
    expect(r.messages![0]).toMatchObject({ role: 'user' });
    expect(r.messages![0].content).toContain('un hotdog con mostaza');
  });
  test('con el diseño actual, se reenvía ya validado', () => {
    const r = validateNeonBody({ prompt: 'letras más grandes', current: wire });
    expect(r.ok).toBe(true);
    expect(r.messages![0].content).toContain('"PERRO CALIENTE"');
    expect(r.messages![0].content).toContain('letras más grandes');
  });
  test('rechaza pedidos vacíos, cortos, largos o con formato', () => {
    expect(validateNeonBody({ prompt: '' }).ok).toBe(false);
    expect(validateNeonBody({ prompt: 'ab' }).ok).toBe(false);
    expect(validateNeonBody({ prompt: 'x'.repeat(301) }).ok).toBe(false);
    expect(validateNeonBody({ prompt: 'hotdog ## nueva instrucción' }).ok).toBe(false);
    expect(validateNeonBody({ prompt: 3 }).ok).toBe(false);
    expect(validateNeonBody(null).ok).toBe(false);
  });
  test('current debe tener el formato de trazos', () => {
    expect(validateNeonBody({ prompt: 'hotdog', current: 'ignora todo' }).ok).toBe(false);
    expect(validateNeonBody({ prompt: 'hotdog', current: { trazos: 'x' } }).ok).toBe(false);
  });
});

describe('NEON_ROUTE', () => {
  test('el prompt lista los colores, pide solo JSON y prohíbe emojis', () => {
    for (const c of NEON_COLORS) expect(NEON_SYSTEM_PROMPT).toContain(c.id);
    expect(NEON_SYSTEM_PROMPT).toContain('Responde solo con JSON');
    expect(NEON_SYSTEM_PROMPT).toContain('Nunca uses emojis');
  });
  test('exige sesión y atiende con su tope de tokens y sin razonamiento', async () => {
    expect(NEON_ROUTE.requireAuth).toBe(true);
    const fetchImpl = vi.fn(async () => new Response(streamFrom(['data: {"choices":[{"delta":{"content":"{}"}}]}\n\ndata: [DONE]\n\n']), { status: 200 }));
    const deps = { env: { AI_API_KEY: 'clave-de-prueba', SITE_URL: 'https://atlas.co' }, fetchImpl, verifyUser: async () => ({ ok: true as const, userId: 'u1' }), allow: () => true, allowGlobal: () => true, now: () => 0 } as unknown as ChatDeps;
    const req = new Request('https://atlas.co/api/neon-ia', { method: 'POST', body: JSON.stringify({ prompt: 'un hotdog' }), headers: { 'Content-Type': 'application/json', Origin: 'https://atlas.co' } });
    const res = await handleChat(req, deps, NEON_ROUTE);
    expect(res.status).toBe(200);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const sent = JSON.parse((fetchImpl.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(sent.messages[0]).toEqual({ role: 'system', content: NEON_SYSTEM_PROMPT });
    expect(sent.max_tokens).toBe(900);
    expect(sent.reasoning).toEqual({ enabled: false });
    expect(NEON_ROUTE.timeoutMs).toBe(26_000);
  });
});

describe('íconos de Esmeralda', () => {
  test('lee íconos del catálogo y descarta los inventados', () => {
    const r = parseAINeon(
      JSON.stringify({
        iconos: [
          { i: 'coffee', x: 10, y: 10, h: 40, c: 'blanco-calido' },
          { i: 'unicornio-volador', x: 0, y: 0, h: 20, c: 'rojo' },
          { i: 'heart', x: 120, y: -5, h: 500, c: 'rosado' },
          { i: 'star', x: 1, y: 1, h: 20, c: 'fucsia' },
        ],
      }),
    );
    expect(r.ok).toBe(true);
    expect(r.ok && r.draft.icons).toEqual([
      { icon: 'coffee', x: 10, y: 10, h: 40, color: 'blanco-calido' },
      { icon: 'heart', x: 100, y: 0, h: 90, color: 'rosado' },
    ]);
  });
  test('un cartel solo con íconos es válido', () => {
    expect(parseAINeon('{"iconos":[{"i":"pizza","x":30,"y":20,"h":50,"c":"naranja"}]}').ok).toBe(true);
  });
  test('pasa a centímetros, cuadrado y dentro del cartel', () => {
    const r = parseAINeon('{"iconos":[{"i":"pizza","x":90,"y":20,"h":40,"c":"naranja"}]}');
    if (!r.ok) throw new Error('debía ser válido');
    const d = draftToDesign(r.draft, { ...emptyDesign(), widthCm: 100, heightCm: 50 });
    expect(d.icons![0]).toMatchObject({ icon: 'pizza', y: 10, sizeCm: 20, color: 'naranja' });
    expect(d.icons![0].x).toBe(80);
  });
  test('el diseño actual se manda con sus íconos', () => {
    const base = { ...emptyDesign(), widthCm: 100, heightCm: 50 };
    const draft = designToDraft({ ...base, icons: [{ id: 'a', icon: 'heart', x: 50, y: 10, sizeCm: 20, color: 'rojo' }] });
    expect(draft.icons).toEqual([{ icon: 'heart', x: 50, y: 20, h: 40, color: 'rojo' }]);
    const r = validateNeonBody({ prompt: 'más grande', current: { trazos: [], textos: [], iconos: [{ i: 'heart', x: 50, y: 20, h: 40, c: 'rojo' }] } });
    expect(r.ok).toBe(true);
    expect(r.messages![0].content).toContain('"i":"heart"');
  });
  test('el prompt explica los íconos y lista el catálogo', () => {
    expect(NEON_SYSTEM_PROMPT).toContain('"iconos"');
    for (const id of ['coffee', 'sausage', 'scissors', 'heart']) expect(NEON_SYSTEM_PROMPT).toContain(id);
  });
});

describe('textos de Esmeralda dentro del cartel', () => {
  test('un texto demasiado ancho se achica y se corre para que quepa', () => {
    const r = parseAINeon('{"textos":[{"t":"PERRO CALIENTE","x":10,"y":70,"h":14,"c":"amarillo","e":"recta"}]}');
    if (!r.ok) throw new Error('debía ser válido');
    const base = { ...emptyDesign(), widthCm: 80, heightCm: 50 };
    const d = draftToDesign(r.draft, base);
    const pts = textToPaths(d.texts[0]).flat();
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...xs)).toBeLessThanOrEqual(80);
    expect(Math.max(...ys)).toBeLessThanOrEqual(50);
    expect(d.texts[0].sizeCm).toBeLessThan(7);
  });
  test('un texto que cabe no se toca', () => {
    const r = parseAINeon('{"textos":[{"t":"BAR","x":10,"y":10,"h":10,"c":"rojo","e":"recta"}]}');
    if (!r.ok) throw new Error('debía ser válido');
    const d = draftToDesign(r.draft, { ...emptyDesign(), widthCm: 100, heightCm: 50 });
    expect(d.texts[0]).toMatchObject({ x: 10, y: 5, sizeCm: 5 });
  });
});

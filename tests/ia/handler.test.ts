import { describe, expect, test, vi } from 'vitest';
import { DEFAULT_TIMEOUT_MS, handleChat, SYSTEM_PROMPT, type ChatDeps } from '../../netlify/lib/ia/handler';
import { readEvents, streamFrom } from './helpers';

// No tiene forma de key real a propósito, para que el guardia del repositorio no la marque.
const KEY = 'clave-super-secreta-de-prueba';
const ORIGIN = 'https://atlas.co';
const env = { AI_API_KEY: KEY, SITE_URL: ORIGIN };
const okStream = () =>
  new Response(streamFrom(['data: {"choices":[{"delta":{"content":"Hola"}}]}\n\ndata: [DONE]\n\n']), { status: 200 });

const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request('https://atlas.co/api/chat', {
    method: 'POST',
    body: typeof body === 'string' ? body : JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', Origin: ORIGIN, ...headers },
  });

const valid = { messages: [{ role: 'user', content: 'hola' }] };

const deps = (over: Partial<ChatDeps> = {}) => {
  const fetchImpl = vi.fn(async (_url: string | URL | Request, _init?: RequestInit) => okStream());
  return { env, fetchImpl, allow: () => true, allowGlobal: () => true, now: () => 0, ...over } as ChatDeps & {
    fetchImpl: typeof fetchImpl;
  };
};

const fullText = async (res: Response) => res.text();

describe('handleChat: puerta de entrada', () => {
  test('GET → 405', async () => {
    const res = await handleChat(new Request('https://atlas.co/api/chat', { headers: { Origin: ORIGIN } }), deps());
    expect(res.status).toBe(405);
  });

  test('Content-Type distinto de JSON → 415', async () => {
    const res = await handleChat(post('hola', { 'Content-Type': 'text/plain' }), deps());
    expect(res.status).toBe(415);
  });

  test('sin Origin → 403', async () => {
    const req = new Request('https://atlas.co/api/chat', {
      method: 'POST',
      body: JSON.stringify(valid),
      headers: { 'Content-Type': 'application/json' },
    });
    expect((await handleChat(req, deps())).status).toBe(403);
  });

  test('Origin ajeno → 403 y no llama al proveedor', async () => {
    const d = deps();
    const res = await handleChat(post(valid, { Origin: 'https://malo.com' }), d);
    expect(res.status).toBe(403);
    expect(d.fetchImpl).not.toHaveBeenCalled();
  });

  test('sin AI_API_KEY → 503', async () => {
    const res = await handleChat(post(valid), deps({ env: { SITE_URL: ORIGIN } }));
    expect(res.status).toBe(503);
  });

  test('AI_BASE_URL http no local → 503 y la key no sale', async () => {
    const d = deps({ env: { ...env, AI_BASE_URL: 'http://proveedor.com/v1' } });
    expect((await handleChat(post(valid), d)).status).toBe(503);
    expect(d.fetchImpl).not.toHaveBeenCalled();
  });

  test('freno por IP → 429', async () => {
    const res = await handleChat(post(valid), deps({ allow: () => false }));
    expect(res.status).toBe(429);
  });

  test('freno global → 429', async () => {
    const res = await handleChat(post(valid), deps({ allowGlobal: () => false }));
    expect(res.status).toBe(429);
  });

  test('frena por la IP real del visitante', async () => {
    const allow = vi.fn(() => true);
    await handleChat(post(valid, { 'x-nf-client-connection-ip': '9.9.9.9', 'x-forwarded-for': '1.1.1.1' }), deps({ allow }));
    expect(allow).toHaveBeenCalledWith('9.9.9.9', 0);
  });

  test('cuerpo de más de 64 KB → 413 aunque Content-Length mienta', async () => {
    const big = JSON.stringify({ messages: [{ role: 'user', content: 'x'.repeat(70_000) }] });
    const res = await handleChat(post(big, { 'Content-Length': '10' }), deps());
    expect(res.status).toBe(413);
  });

  test('JSON roto → 400', async () => {
    expect((await handleChat(post('{roto'), deps())).status).toBe(400);
  });

  test('cuerpo inválido → 400 con mensaje', async () => {
    const res = await handleChat(post({ messages: [] }), deps());
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBeTruthy();
  });

  test('cabeceras no-store y nosniff, sin CORS abierto', async () => {
    for (const res of [await handleChat(post(valid), deps()), await handleChat(post(valid, { Origin: 'https://malo.com' }), deps())]) {
      expect(res.headers.get('Cache-Control')).toBe('no-store');
      expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
      expect(res.headers.get('Access-Control-Allow-Origin')).toBeNull();
    }
  });
});

describe('handleChat: llamada al proveedor', () => {
  test('envía modelo, instrucciones y key solo en Authorization', async () => {
    const d = deps();
    await handleChat(post(valid), d);
    const [url, init] = d.fetchImpl.mock.calls[0];
    expect(url).toBe('https://openrouter.ai/api/v1/chat/completions');
    const headers = init!.headers as Record<string, string>;
    expect(headers.Authorization).toBe(`Bearer ${KEY}`);
    const body = JSON.parse(init!.body as string);
    expect(body.model).toBe('nvidia/nemotron-3-ultra-550b-a55b:free');
    expect(body.messages[0]).toEqual({ role: 'system', content: SYSTEM_PROMPT });
    expect(body.messages.at(-1)).toEqual({ role: 'user', content: 'hola' });
    expect(body.stream).toBe(true);
    expect(body.max_tokens).toBe(700);
    // Sin razonamiento: responde más rápido y cabe en el límite de 30 s de Netlify.
    expect(body.reasoning).toEqual({ enabled: false });
    expect(init!.body as string).not.toContain(KEY);
    // Con un solo modelo no se manda la lista: sirve igual con servidores que no son OpenRouter.
    expect(body.models).toBeUndefined();
  });

  test('con modelos de respaldo, OpenRouter recibe la lista completa en orden', async () => {
    const d = deps({ env: { ...env, AI_MODEL: 'google/gemma:free,nvidia/nemotron:free' } });
    await handleChat(post(valid), d);
    const body = JSON.parse(d.fetchImpl.mock.calls[0][1]!.body as string);
    expect(body.model).toBe('google/gemma:free');
    expect(body.models).toEqual(['google/gemma:free', 'nvidia/nemotron:free']);
  });

  test('éxito → NDJSON con content y done', async () => {
    const res = await handleChat(post(valid), deps());
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toContain('application/x-ndjson');
    expect(await readEvents(res.body!)).toEqual([{ type: 'content', text: 'Hola' }, { type: 'done' }]);
  });

  test('proveedor 429 → evento de cupo agotado', async () => {
    const d = deps({ fetchImpl: vi.fn(async () => new Response('limit', { status: 429 })) });
    const events = await readEvents((await handleChat(post(valid), d)).body!);
    expect(events[0]).toEqual({ type: 'error', message: expect.stringContaining('cupo gratuito') });
    expect(events.at(-1)).toEqual({ type: 'done' });
  });

  test('proveedor 401 → mensaje de configuración, sin la key', async () => {
    const d = deps({ fetchImpl: vi.fn(async () => new Response('bad key', { status: 401 })) });
    const text = await fullText(await handleChat(post(valid), d));
    expect(text).toContain('no está bien configurada');
    expect(text).not.toContain(KEY);
  });

  test('el error del proveedor no se reenvía', async () => {
    const d = deps({ fetchImpl: vi.fn(async () => new Response('detalle-secreto del proveedor', { status: 500 })) });
    const text = await fullText(await handleChat(post(valid), d));
    expect(text).not.toContain('detalle-secreto');
    expect(text).toContain('no respondió');
  });

  test('proveedor más lento que el límite → evento de tiempo', async () => {
    const slow = vi.fn(
      (_url: string | URL | Request, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
        }),
    );
    const events = await readEvents((await handleChat(post(valid), deps({ fetchImpl: slow, timeoutMs: 10 }))).body!);
    expect(events[0]).toEqual({ type: 'error', message: expect.stringContaining('tardó demasiado') });
  });

  test('la key nunca aparece en ninguna respuesta ni registro', async () => {
    const logs: string[] = [];
    const spies = (['log', 'warn', 'error', 'info'] as const).map((m) =>
      vi.spyOn(console, m).mockImplementation((...args: unknown[]) => void logs.push(args.join(' '))),
    );
    const cases = [
      deps(),
      deps({ fetchImpl: vi.fn(async () => new Response(KEY, { status: 401 })) }),
      deps({ fetchImpl: vi.fn(async () => Promise.reject(new Error(KEY))) }),
    ];
    for (const d of cases) expect(await fullText(await handleChat(post(valid), d))).not.toContain(KEY);
    spies.forEach((s) => s.mockRestore());
    expect(logs.join('\n')).not.toContain(KEY);
    expect(logs.join('\n')).not.toContain('hola');
  });
});

describe('handleChat: correcciones de la revisión', () => {
  test('acepta su mismo dominio aunque no esté en las variables (vistas previas de Netlify)', async () => {
    const res = await handleChat(post(valid), deps({ env: { AI_API_KEY: KEY } }));
    expect(res.status).toBe(200);
  });

  test('si el visitante corta la respuesta, se cancela la llamada al proveedor', async () => {
    let signal: AbortSignal | undefined;
    const hanging = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      signal = init?.signal ?? undefined;
      return new Response(new ReadableStream({ pull() {} }), { status: 200 });
    });
    const res = await handleChat(post(valid), deps({ fetchImpl: hanging }));
    await res.body!.cancel();
    expect(signal?.aborted).toBe(true);
  });

  test('el 429 del proveedor no manda al visitante a esperar hasta mañana', async () => {
    const d = deps({ fetchImpl: vi.fn(async () => new Response('limit', { status: 429 })) });
    const events = await readEvents((await handleChat(post(valid), d)).body!);
    expect(events[0]).toEqual({ type: 'error', message: expect.stringContaining('unos minutos') });
  });

  test('el límite propio de tiempo avisa antes del corte de Netlify (30 s)', () => {
    expect(DEFAULT_TIMEOUT_MS).toBeLessThan(30_000);
  });

  test('la IA se llama Esmeralda y pide respuestas breves', () => {
    expect(SYSTEM_PROMPT).toContain('Esmeralda');
    expect(SYSTEM_PROMPT).toMatch(/200 palabras/);
    expect(SYSTEM_PROMPT).toMatch(/emojis/);
  });
});

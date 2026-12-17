import { describe, expect, test, vi } from 'vitest';
import { bearerToken, createVerifyUser } from '../../netlify/lib/ia/auth';
import { CHAT_ROUTE, handleChat, type ChatDeps } from '../../netlify/lib/ia/handler';
import { readEvents, streamFrom } from './helpers';

const ORIGIN = 'https://atlas.co';
const SUPABASE = 'https://proyecto.supabase.co';
// Valores de prueba: sin forma de key real, para que el guardia del repositorio no los marque.
const env = { AI_API_KEY: 'clave-de-prueba', SITE_URL: ORIGIN, SUPABASE_URL: SUPABASE, SUPABASE_PUBLISHABLE_KEY: 'publicable-de-prueba' };
const b64url = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
// Token con la verificación en dos pasos hecha (aal2) y otro abierto solo con la contraseña (aal1).
const TOKEN = `aaa.${b64url({ sub: 'x', aal: 'aal2' })}.ccc`;
const TOKEN_AAL1 = `aaa.${b64url({ sub: 'x', aal: 'aal1' })}.ccc`;
const USER_ID = '22222222-2222-4222-8222-222222222222';

const modelStream = () =>
  new Response(streamFrom(['data: {"choices":[{"delta":{"content":"Hola"}}]}\n\ndata: [DONE]\n\n']), { status: 200 });

/** fetch falso: Supabase Auth responde según `auth`; cualquier otra URL es el modelo. */
const fakeFetch = (auth: () => Response | Promise<Response>) =>
  vi.fn(async (url: string | URL | Request, _init?: RequestInit) => (String(url).startsWith(SUPABASE) ? auth() : modelStream()));

const post = (headers: Record<string, string> = {}) =>
  new Request('https://atlas.co/api/chat', {
    method: 'POST',
    body: JSON.stringify({ messages: [{ role: 'user', content: 'hola' }] }),
    headers: { 'Content-Type': 'application/json', Origin: ORIGIN, ...headers },
  });

const userOk = () => new Response(JSON.stringify({ id: USER_ID, email: 'a@b.co' }), { status: 200 });
const modelCalls = (f: ReturnType<typeof fakeFetch>) => f.mock.calls.filter(([url]) => !String(url).startsWith(SUPABASE));

const deps = (fetchImpl: typeof fetch, over: Partial<ChatDeps> = {}): ChatDeps => ({
  env, fetchImpl, allow: () => true, allowGlobal: () => true, now: () => 0, ...over,
});

describe('bearerToken', () => {
  const req = (value?: string) => new Request('https://atlas.co', { headers: value ? { Authorization: value } : {} });
  test('acepta un JWT con forma válida', () => expect(bearerToken(req(`Bearer ${TOKEN}`))).toBe(TOKEN));
  test('rechaza sin cabecera, otro esquema o texto que no es JWT', () => {
    expect(bearerToken(req())).toBeNull();
    expect(bearerToken(req(`Basic ${TOKEN}`))).toBeNull();
    expect(bearerToken(req('Bearer hola'))).toBeNull();
    expect(bearerToken(req(`Bearer ${'a.'.repeat(3000)}b`))).toBeNull();
  });
});

describe('/api/chat exige sesión', () => {
  test('sin token → 401 y no llama a Supabase, al modelo ni a la búsqueda', async () => {
    const f = fakeFetch(userOk);
    const res = await handleChat(post(), deps(f as unknown as typeof fetch));
    expect(res.status).toBe(401);
    expect(f).not.toHaveBeenCalled();
  });

  test('token que Supabase rechaza → 401 y no llama al modelo', async () => {
    const f = fakeFetch(() => new Response('{}', { status: 401 }));
    const res = await handleChat(post({ Authorization: `Bearer ${TOKEN}` }), deps(f as unknown as typeof fetch));
    expect(res.status).toBe(401);
    expect(modelCalls(f)).toHaveLength(0);
  });

  test('sesión sin la verificación en dos pasos (aal1) → 401 y no llama al modelo', async () => {
    const f = fakeFetch(userOk);
    const res = await handleChat(post({ Authorization: `Bearer ${TOKEN_AAL1}` }), deps(f as unknown as typeof fetch));
    expect(res.status).toBe(401);
    expect(modelCalls(f)).toHaveLength(0);
  });

  test('sesión anónima de Supabase → 401', async () => {
    const f = fakeFetch(() => new Response(JSON.stringify({ id: USER_ID, is_anonymous: true }), { status: 200 }));
    const res = await handleChat(post({ Authorization: `Bearer ${TOKEN}` }), deps(f as unknown as typeof fetch));
    expect(res.status).toBe(401);
    expect(modelCalls(f)).toHaveLength(0);
  });

  test('Supabase sin configurar en el servidor → 503 (cerrado por defecto)', async () => {
    const f = fakeFetch(userOk);
    const res = await handleChat(
      post({ Authorization: `Bearer ${TOKEN}` }),
      deps(f as unknown as typeof fetch, { env: { AI_API_KEY: 'clave-de-prueba', SITE_URL: ORIGIN } }),
    );
    expect(res.status).toBe(503);
    expect(f).not.toHaveBeenCalled();
  });

  test('Supabase caído o lento → 503 y no se atiende', async () => {
    const down = fakeFetch(() => Promise.reject(new Error('caído')));
    const a = await handleChat(post({ Authorization: `Bearer ${TOKEN}` }), deps(down as unknown as typeof fetch));
    expect(a.status).toBe(503);
    const err = fakeFetch(() => new Response('x', { status: 500 }));
    const b = await handleChat(post({ Authorization: `Bearer ${TOKEN}` }), deps(err as unknown as typeof fetch));
    expect(b.status).toBe(503);
    expect(modelCalls(down)).toHaveLength(0);
    expect(modelCalls(err)).toHaveLength(0);
  });

  test('token válido: verifica con la clave publicable y atiende', async () => {
    const f = fakeFetch(userOk);
    const res = await handleChat(post({ Authorization: `Bearer ${TOKEN}` }), deps(f as unknown as typeof fetch));
    expect(res.status).toBe(200);
    expect((await readEvents(res.body!)).some((e) => e.type === 'content')).toBe(true);
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(`${SUPABASE}/auth/v1/user`);
    const headers = init.headers as Record<string, string>;
    expect(headers.apikey).toBe('publicable-de-prueba');
    expect(headers.Authorization).toBe(`Bearer ${TOKEN}`);
    expect(modelCalls(f)).toHaveLength(1);
  });

  test('límite por cuenta → 429 con el id del usuario como clave', async () => {
    const f = fakeFetch(userOk);
    const allowUser = vi.fn(() => false);
    const res = await handleChat(post({ Authorization: `Bearer ${TOKEN}` }), deps(f as unknown as typeof fetch, { allowUser }));
    expect(res.status).toBe(429);
    expect(allowUser).toHaveBeenCalledWith(USER_ID, 0);
    expect(modelCalls(f)).toHaveLength(0);
  });

  test('la ruta del chat exige sesión; el error no revela detalles internos', async () => {
    expect(CHAT_ROUTE.requireAuth).toBe(true);
    const f = fakeFetch(() => Promise.reject(new Error('secreto-interno-xyz')));
    const res = await handleChat(post({ Authorization: `Bearer ${TOKEN}` }), deps(f as unknown as typeof fetch));
    expect(await res.text()).not.toContain('secreto-interno-xyz');
  });
});

describe('createVerifyUser', () => {
  test('no acepta una URL de Supabase que no sea https (salvo localhost)', async () => {
    const f = vi.fn();
    const verify = createVerifyUser({ ...env, SUPABASE_URL: 'http://evil.com' }, f as unknown as typeof fetch);
    expect((await verify(post({ Authorization: `Bearer ${TOKEN}` }))).status).toBe(503);
    expect(f).not.toHaveBeenCalled();
  });
});

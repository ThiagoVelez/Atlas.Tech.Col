import { describe, expect, test, vi } from 'vitest';
import { handleChat, CHAT_ROUTE, type ChatDeps } from '../../netlify/lib/ia/handler';
import { LEVELS, weightedTokens } from '../../netlify/lib/ia/levels';
import { validateBody } from '../../netlify/lib/ia/validate';
import { createTokenQuota } from '../../netlify/lib/ia/tokenQuota';

const ORIGIN = 'https://atlas.co';
const SUPA = { SUPABASE_URL: 'https://proyecto.supabase.co', SUPABASE_SECRET_KEY: 'sb_secret_x' };

/** Proveedor y Supabase simulados: el modelo informa 400 tokens gastados. */
const setup = (extraEnv: Record<string, string> = {}) => {
  const added: number[] = [];
  const fetchImpl = vi.fn(async (url: unknown, init?: RequestInit) => {
    const u = String(url);
    if (u.endsWith('/ia_tokens_add')) {
      added.push(JSON.parse(String(init?.body)).p_tokens);
      return new Response('null', { status: 200 });
    }
    if (u.endsWith('/ia_tokens_used')) return new Response('0', { status: 200 });
    const sse = 'data: {"choices":[{"delta":{"content":"Hola"}}]}\ndata: {"choices":[{"delta":{}}],"usage":{"total_tokens":400}}\ndata: [DONE]\n\n';
    return new Response(sse, { status: 200 });
  });
  const env = { AI_API_KEY: 'clave-de-prueba', SITE_URL: ORIGIN, ...SUPA, ...extraEnv };
  const deps = {
    env,
    fetchImpl,
    verifyUser: async () => ({ ok: true as const, userId: 'u1' }),
    tokenQuota: createTokenQuota(env, fetchImpl as unknown as typeof fetch),
    allow: () => true,
    allowGlobal: () => true,
    now: () => Date.now(),
  } as unknown as ChatDeps;
  const modelCall = () => {
    const call = fetchImpl.mock.calls.find(([u]) => String(u).endsWith('/chat/completions')) as unknown as [string, RequestInit];
    return JSON.parse(call[1].body as string);
  };
  return { deps, added, modelCall };
};

const post = (body: unknown) =>
  new Request(`${ORIGIN}/api/chat`, { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json', Origin: ORIGIN } });

const ask = (level?: unknown) => ({ messages: [{ role: 'user', content: 'Hola' }], ...(level === undefined ? {} : { level }) });

describe('niveles de intensidad', () => {
  test('validación: niveles conocidos y Medio por defecto', () => {
    expect(validateBody(ask('alto')).level).toBe('alto');
    expect(validateBody(ask()).level).toBe('medio');
    expect(validateBody(ask('ultra')).level).toBe('medio');
  });

  test('peso en el uso: Bajo la mitad, Alto el doble', () => {
    expect(weightedTokens(400, 'bajo')).toBe(200);
    expect(weightedTokens(400, 'medio')).toBe(400);
    expect(weightedTokens(400, 'alto')).toBe(800);
    expect(weightedTokens(1, 'bajo')).toBe(1);
    expect(weightedTokens(0, 'alto')).toBe(0);
  });

  test.each([
    ['bajo', 200],
    ['medio', 400],
    ['alto', 800],
  ] as const)('nivel %s: tope de tokens, instrucción y uso descontado', async (level, expected) => {
    const { deps, added, modelCall } = setup();
    const res = await handleChat(post(ask(level)), deps, CHAT_ROUTE);
    const lines = (await res.text()).trim().split('\n').map((l) => JSON.parse(l));
    const sent = modelCall();
    expect(sent.max_tokens).toBe(LEVELS[level].maxTokens);
    expect(sent.messages[1]).toEqual({ role: 'system', content: LEVELS[level].prompt });
    expect(added).toEqual([expected]);
    expect(lines.find((e) => e.type === 'usage').usage.day.used).toBe(expected);
  });

  test('Alto usa AI_MODEL_ALTO si está configurado, con los modelos de siempre de respaldo', async () => {
    const { deps, modelCall } = setup({ AI_MODEL: 'base/modelo', AI_MODEL_ALTO: 'mejor/modelo' });
    await (await handleChat(post(ask('alto')), deps, CHAT_ROUTE)).text();
    const sent = modelCall();
    expect(sent.model).toBe('mejor/modelo');
    expect(sent.models[1]).toBe('base/modelo');
  });
});

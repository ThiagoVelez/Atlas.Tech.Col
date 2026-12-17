import { describe, expect, test, vi } from 'vitest';
import { createDailyQuota } from '../../netlify/lib/ia/dailyQuota';
import { handleChat, type ChatDeps } from '../../netlify/lib/ia/handler';

const env = { SUPABASE_URL: 'https://proyecto.supabase.co', SUPABASE_SECRET_KEY: 'sb_secret_x' };

/** Supabase simulado: cuenta usos por clave como lo hace ia_consume. */
const fakeSupabase = (status = 200) => {
  const hits = new Map<string, number>();
  const fetchImpl = vi.fn(async (_url: unknown, init?: RequestInit) => {
    if (status !== 200) return new Response('{}', { status });
    const { p_bucket, p_limit } = JSON.parse(String(init?.body));
    const n = (hits.get(p_bucket) ?? 0) + 1;
    hits.set(p_bucket, n);
    return new Response(JSON.stringify(n <= p_limit), { status: 200 });
  });
  return { fetchImpl, hits };
};

describe('cupo diario de las IA públicas', () => {
  test('sin Supabase configurado no hay cupo (solo frenos por minuto)', () => {
    expect(createDailyQuota({}, fetch, 'ats', { perVisitor: 2, global: 5 })).toBeNull();
  });

  test('corta al visitante al pasar su cupo, sin guardar su IP', async () => {
    const { fetchImpl, hits } = fakeSupabase();
    const quota = createDailyQuota(env, fetchImpl as unknown as typeof fetch, 'ats', { perVisitor: 2, global: 100 })!;
    expect(await quota('1.2.3.4')).toBe('ok');
    expect(await quota('1.2.3.4')).toBe('ok');
    expect(await quota('1.2.3.4')).toBe('over');
    expect(await quota('5.6.7.8')).toBe('ok');
    expect([...hits.keys()].some((k) => k.includes('1.2.3.4'))).toBe(false);
    const init = fetchImpl.mock.calls[0][1] as RequestInit;
    expect(fetchImpl.mock.calls[0][0]).toBe('https://proyecto.supabase.co/rest/v1/rpc/ia_consume');
    expect((init.headers as Record<string, string>).apikey).toBe('sb_secret_x');
  });

  test('el tope global corta aunque cada visitante tenga cupo', async () => {
    const { fetchImpl } = fakeSupabase();
    const quota = createDailyQuota(env, fetchImpl as unknown as typeof fetch, 'neon', { perVisitor: 10, global: 2 })!;
    expect(await quota('a')).toBe('ok');
    expect(await quota('b')).toBe('ok');
    expect(await quota('c')).toBe('over');
  });

  test('si Supabase falla, se niega; si falta la migración, deja pasar', async () => {
    const down = createDailyQuota(env, fakeSupabase(500).fetchImpl as unknown as typeof fetch, 'ats', { perVisitor: 2, global: 5 })!;
    expect(await down('a')).toBe('error');
    const missing = createDailyQuota(env, fakeSupabase(404).fetchImpl as unknown as typeof fetch, 'ats', { perVisitor: 2, global: 5 })!;
    expect(await missing('a')).toBe('ok');
  });

  test('el manejador responde 429 sin llamar al modelo cuando se acabó el cupo', async () => {
    const fetchImpl = vi.fn();
    const deps: ChatDeps = {
      env: { AI_API_KEY: 'k', AI_BASE_URL: 'https://ia.example.com/v1', AI_MODEL: 'm' },
      fetchImpl: fetchImpl as unknown as typeof fetch,
      allow: () => true,
      allowGlobal: () => true,
      dailyQuota: async () => 'over',
      now: () => 0,
    };
    const req = new Request('https://sitio.com/api/ats-ia', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'https://sitio.com' },
      body: '{}',
    });
    const res = await handleChat(req, deps, { systemPrompt: 'x', validate: () => ({ ok: false, error: 'x' }), maxTokens: 10, reasoning: false });
    expect(res.status).toBe(429);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});

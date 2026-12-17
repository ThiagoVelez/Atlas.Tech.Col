import { describe, expect, test, vi } from 'vitest';
import { createTokenQuota, exhausted, periods, TOKEN_LIMITS } from '../../netlify/lib/ia/tokenQuota';
import { translateStream } from '../../netlify/lib/ia/stream';
import { handleUsage } from '../../netlify/lib/ia/usage';
import { formatTokens, parseUsage, percent, usageSummary } from '../../utils/ia/usage';

const env = { SUPABASE_URL: 'https://proyecto.supabase.co', SUPABASE_SECRET_KEY: 'sb_secret_x' };

/** Supabase simulado con las funciones ia_tokens_add / ia_tokens_used. */
const fakeSupabase = () => {
  const rows: { bucket: string; day: string; tokens: number }[] = [];
  const fetchImpl = vi.fn(async (url: unknown, init?: RequestInit) => {
    const args = JSON.parse(String(init?.body));
    if (String(url).endsWith('/ia_tokens_add')) {
      rows.push({ bucket: args.p_bucket, day: args.p_day, tokens: args.p_tokens });
      return new Response('null', { status: 200 });
    }
    const sum = rows.filter((r) => r.bucket === args.p_bucket && r.day >= args.p_since).reduce((n, r) => n + r.tokens, 0);
    return new Response(JSON.stringify(sum), { status: 200 });
  });
  return { fetchImpl, rows };
};

describe('periodos en hora de Colombia', () => {
  test('el día empieza a medianoche de Colombia y la semana el lunes', () => {
    // Miércoles 17 de diciembre de 2026, 03:00 UTC = martes 16, 10:00 p.m. en Colombia.
    const p = periods(Date.UTC(2026, 11, 17, 3, 0));
    expect(p.today).toBe('2026-12-16');
    expect(p.weekStart).toBe('2026-12-14');
    expect(p.dayReset).toBe('2026-12-17T05:00:00.000Z');
    expect(p.weekReset).toBe('2026-12-21T05:00:00.000Z');
  });
});

describe('uso en tokens', () => {
  test('suma por cuenta y avisa al llegar al tope del día', async () => {
    const { fetchImpl } = fakeSupabase();
    const q = createTokenQuota(env, fetchImpl as unknown as typeof fetch)!;
    const bucket = await q.bucket('chat', { userId: 'u1', ip: '1.1.1.1' });
    expect(bucket).toBe('chat:u:u1');
    await q.add(bucket, 1500);
    await q.add(bucket, 500);
    const snap = await q.snapshot('chat', bucket);
    if (snap === 'missing') throw new Error('falta');
    expect(snap.day.used).toBe(2000);
    expect(snap.week?.used).toBe(2000);
    expect(exhausted(snap)).toBeNull();
    await q.add(bucket, TOKEN_LIMITS.chat.day);
    expect(exhausted((await q.snapshot('chat', bucket)) as never)).toBe('day');
  });

  test('los visitantes van por un resumen de su IP, nunca la IP', async () => {
    const q = createTokenQuota(env, fakeSupabase().fetchImpl as unknown as typeof fetch)!;
    const bucket = await q.bucket('ats', { ip: '203.0.113.9' });
    expect(bucket).toMatch(/^ats:v:[0-9a-f]{40}$/);
    expect(bucket).not.toContain('203.0.113.9');
    expect(await q.bucket('ats', { ip: '203.0.113.9' })).toBe(bucket);
  });

  test('el stream cuenta los tokens que informa el proveedor y manda el evento de uso', async () => {
    const sse = [
      'data: {"choices":[{"delta":{"content":"Hola"}}]}',
      'data: {"choices":[{"delta":{}}],"usage":{"total_tokens":321}}',
      'data: [DONE]',
      '',
    ].join('\n');
    const onUsage = vi.fn(async (tokens: number) => ({ type: 'usage' as const, usage: { tool: 'chat' as const, day: { used: tokens, limit: 10, resetAt: new Date().toISOString() } } }));
    const out = await new Response(translateStream(new Response(sse).body!, { onUsage })).text();
    expect(onUsage).toHaveBeenCalledWith(321);
    const events = out.trim().split('\n').map((l) => JSON.parse(l).type);
    expect(events).toEqual(['content', 'usage', 'done']);
  });

  test('sin datos del proveedor, estima unos 4 caracteres por token', async () => {
    const sse = 'data: {"choices":[{"delta":{"content":"12345678"}}]}\ndata: [DONE]\n';
    const onUsage = vi.fn(async () => null);
    await new Response(translateStream(new Response(sse).body!, { onUsage, promptChars: 8 })).text();
    expect(onUsage).toHaveBeenCalledWith(4);
  });

  test('/api/uso: todas las herramientas piden sesión y el uso es de la cuenta', async () => {
    const { fetchImpl } = fakeSupabase();
    const tokenQuota = createTokenQuota(env, fetchImpl as unknown as typeof fetch);
    const base = { env, fetchImpl: fetchImpl as unknown as typeof fetch, tokenQuota, allow: () => true, now: Date.now };
    const out = { ...base, verifyUser: async () => ({ ok: false as const, status: 401 as const }) };
    expect((await handleUsage(new Request('https://s.co/api/uso?h=chat'), out)).status).toBe(401);
    expect((await handleUsage(new Request('https://s.co/api/uso?h=neon'), out)).status).toBe(401);
    const inside = { ...base, verifyUser: async () => ({ ok: true as const, userId: 'u1' }) };
    const res = await handleUsage(new Request('https://s.co/api/uso?h=neon'), inside);
    const data = await res.json();
    expect(data.usage.day).toMatchObject({ used: 0, limit: TOKEN_LIMITS.neon.day });
    expect((await handleUsage(new Request('https://s.co/api/uso?h=otra'), inside)).status).toBe(400);
    expect(await tokenQuota!.bucket('neon', { userId: 'u1', ip: '1.2.3.4' })).toBe('neon:u:u1');
  });
});

describe('contador en la página', () => {
  test('formato, porcentaje y frase', () => {
    expect(formatTokens(950)).toBe('950');
    expect(formatTokens(12_345)).toBe('12,3 k');
    expect(formatTokens(250_000)).toBe('250 k');
    const w = { used: 30_600, limit: 60_000, resetAt: '2026-12-18T05:00:00.000Z' };
    expect(percent(w)).toBe(51);
    expect(usageSummary({ tool: 'chat', day: w })).toMatch(/mitad/);
    expect(parseUsage({ tool: 'chat', day: { used: 'x' } })).toBeNull();
  });
});

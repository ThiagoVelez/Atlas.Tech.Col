import { describe, expect, test, vi } from 'vitest';
import { handleDeleteAccount } from '../../netlify/lib/cuenta/eliminar';

const ORIGIN = 'https://atlas.co';
const USER = '22222222-2222-2222-2222-222222222222';
const env = { SUPABASE_URL: 'https://p.supabase.co', SUPABASE_SECRET_KEY: 'sb_secret_x', SITE_URL: ORIGIN };

const setup = (ok = true) => {
  const fetchImpl = vi.fn(async (url: unknown, init?: RequestInit) => {
    const u = String(url);
    if (u.includes('/object/list/avatars')) return new Response(JSON.stringify([{ name: 'avatar-1.webp' }]), { status: 200 });
    if (u.includes('/object/list/')) return new Response('[]', { status: 200 });
    if (u.includes('/admin/users/')) return new Response('{}', { status: init?.method === 'DELETE' ? 200 : 405 });
    return new Response('{}', { status: 200 });
  });
  const deps = { env, fetchImpl: fetchImpl as unknown as typeof fetch, allow: () => true, now: Date.now, verifyUser: async () => (ok ? { ok: true as const, userId: USER } : { ok: false as const, status: 401 as const }) };
  return { deps, fetchImpl };
};
const req = (body: unknown, origin = ORIGIN) =>
  new Request(`${ORIGIN}/api/cuenta`, { method: 'DELETE', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json', Origin: origin } });

describe('eliminar cuenta', () => {
  test('con sesión y ELIMINAR: borra las imágenes y luego la cuenta', async () => {
    const { deps, fetchImpl } = setup();
    const res = await handleDeleteAccount(req({ confirm: 'ELIMINAR' }), deps);
    expect(res.status).toBe(200);
    const calls = fetchImpl.mock.calls.map(([u, i]) => `${(i as RequestInit).method} ${String(u).replace('https://p.supabase.co', '')}`);
    expect(calls).toContain('DELETE /storage/v1/object/avatars');
    expect(calls.at(-1)).toBe(`DELETE /auth/v1/admin/users/${USER}`);
    const del = fetchImpl.mock.calls.find(([u, i]) => String(u).endsWith('/object/avatars') && (i as RequestInit).method === 'DELETE')!;
    expect(JSON.parse(String((del[1] as RequestInit).body))).toEqual({ prefixes: [`${USER}/avatar-1.webp`] });
  });
  test('sin confirmar no borra nada', async () => {
    const { deps, fetchImpl } = setup();
    expect((await handleDeleteAccount(req({ confirm: 'eliminar' }), deps)).status).toBe(400);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
  test('sin sesión válida → 401', async () => {
    const { deps, fetchImpl } = setup(false);
    expect((await handleDeleteAccount(req({ confirm: 'ELIMINAR' }), deps)).status).toBe(401);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
  test('otro origen → 403', async () => {
    const { deps } = setup();
    expect((await handleDeleteAccount(req({ confirm: 'ELIMINAR' }, 'https://malo.co'), deps)).status).toBe(403);
  });
});

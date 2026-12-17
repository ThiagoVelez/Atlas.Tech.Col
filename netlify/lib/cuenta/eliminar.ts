/**
 * DELETE /api/cuenta: la persona borra su cuenta (derecho de supresión, Ley 1581 de 2012). Exige la
 * sesión con dos pasos y escribir ELIMINAR. Borra sus imágenes de perfil y luego el usuario de Supabase
 * Auth; el perfil y las conversaciones se van solos (on delete cascade). Usa la clave secreta, que nunca
 * llega al navegador.
 */
import { createVerifyUser, type VerifyUser } from '../ia/auth';
import { allowedOrigins } from '../ia/config';
import { readLimited } from '../ia/body';

export type DeleteDeps = {
  env: Record<string, string | undefined>;
  fetchImpl: typeof fetch;
  allow: (key: string, now: number) => boolean;
  now: () => number;
  verifyUser?: VerifyUser;
};

const BUCKETS = ['avatars', 'banners'] as const;
const TIMEOUT_MS = 8_000;

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
  });

const httpsOrigin = (raw: string | undefined) => {
  try {
    const u = new URL((raw ?? '').trim());
    return u.protocol === 'https:' ? u.origin : null;
  } catch {
    return null;
  }
};

const clientIp = (req: Request) =>
  req.headers.get('x-nf-client-connection-ip')?.trim() || req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';

export const handleDeleteAccount = async (req: Request, deps: DeleteDeps): Promise<Response> => {
  if (req.method !== 'DELETE') return json(405, { error: 'Método no permitido.' });
  const origin = req.headers.get('origin');
  if (!origin || (origin !== new URL(req.url).origin && !allowedOrigins(deps.env).includes(origin))) return json(403, { error: 'Origen no permitido.' });
  if (!deps.allow(clientIp(req), deps.now())) return json(429, { error: 'Demasiados intentos. Espera un momento.' });

  const base = httpsOrigin(deps.env.SUPABASE_URL || deps.env.VITE_SUPABASE_URL);
  const key = deps.env.SUPABASE_SECRET_KEY?.trim();
  if (!base || !key) return json(503, { error: 'Las cuentas no están configuradas en el servidor.' });

  const auth = await (deps.verifyUser ?? createVerifyUser(deps.env, deps.fetchImpl))(req);
  if (!auth.ok) return json(auth.status, { error: auth.status === 401 ? 'Inicia sesión de nuevo para eliminar tu cuenta.' : 'No pudimos verificar tu sesión.' });

  const raw = await readLimited(req, 1024);
  let confirm: unknown;
  try {
    confirm = raw ? (JSON.parse(raw) as { confirm?: unknown }).confirm : undefined;
  } catch {
    confirm = undefined;
  }
  if (confirm !== 'ELIMINAR') return json(400, { error: 'Escribe ELIMINAR para confirmar.' });

  const headers = { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' };
  const call = (path: string, init: RequestInit) => deps.fetchImpl(`${base}${path}`, { ...init, headers, signal: AbortSignal.timeout(TIMEOUT_MS) });

  try {
    // 1) Imágenes de la carpeta de la cuenta (si falla, se sigue: lo importante es borrar la cuenta).
    for (const bucket of BUCKETS) {
      const list = await call(`/storage/v1/object/list/${bucket}`, { method: 'POST', body: JSON.stringify({ prefix: auth.userId, limit: 100 }) });
      if (!list.ok) {
        list.body?.cancel().catch(() => {});
        continue;
      }
      const files = ((await list.json()) as { name?: unknown }[]).map((f) => f.name).filter((n): n is string => typeof n === 'string');
      if (files.length) {
        const del = await call(`/storage/v1/object/${bucket}`, { method: 'DELETE', body: JSON.stringify({ prefixes: files.map((n) => `${auth.userId}/${n}`) }) });
        del.body?.cancel().catch(() => {});
      }
    }
    // 2) La cuenta (el perfil y las conversaciones se borran en cascada).
    const res = await call(`/auth/v1/admin/users/${auth.userId}`, { method: 'DELETE' });
    res.body?.cancel().catch(() => {});
    if (!res.ok && res.status !== 404) {
      console.warn(`[cuenta] Supabase respondió ${res.status} al eliminar una cuenta`);
      return json(502, { error: 'No pudimos eliminar la cuenta. Intenta de nuevo en unos minutos.' });
    }
    return json(200, { ok: true });
  } catch {
    console.warn('[cuenta] no se pudo contactar a Supabase para eliminar una cuenta');
    return json(503, { error: 'No pudimos eliminar la cuenta. Intenta de nuevo en unos minutos.' });
  }
};

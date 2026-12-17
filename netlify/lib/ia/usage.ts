/**
 * GET /api/uso?h=chat|ats|neon|quimica: cuánto uso de la IA (en tokens) lleva la persona, para el
 * contador de la página. Esmeralda exige la sesión con los dos pasos; las herramientas públicas van por
 * visitante. Solo lee: nunca suma uso.
 */
import { createVerifyUser, type VerifyUser } from './auth';
import type { TokenQuota, UsageTool } from './tokenQuota';

const TOOLS: readonly UsageTool[] = ['chat', 'ats', 'neon', 'quimica'];

export type UsageDeps = {
  env: Record<string, string | undefined>;
  fetchImpl: typeof fetch;
  tokenQuota: TokenQuota | null;
  allow: (key: string, now: number) => boolean;
  now: () => number;
  verifyUser?: VerifyUser;
};

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Type': 'application/json; charset=utf-8' },
  });

const clientIp = (req: Request) =>
  req.headers.get('x-nf-client-connection-ip')?.trim() || req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';

export const handleUsage = async (req: Request, deps: UsageDeps): Promise<Response> => {
  if (req.method !== 'GET') return json(405, { error: 'Método no permitido.' });
  const tool = new URL(req.url).searchParams.get('h') as UsageTool | null;
  if (!tool || !TOOLS.includes(tool)) return json(400, { error: 'Herramienta desconocida.' });
  if (!deps.allow(clientIp(req), deps.now())) return json(429, { error: 'Demasiadas consultas. Espera un momento.' });

  let userId: string | undefined;
  {
    // Todas las IA son por cuenta: el uso que se muestra es el de la cuenta.
    const auth = await (deps.verifyUser ?? createVerifyUser(deps.env, deps.fetchImpl))(req);
    if (!auth.ok) return json(auth.status, { error: 'Inicia sesión para ver tu uso.' });
    userId = auth.userId;
  }
  // Sin Supabase configurado (o sin la migración) no hay contador: la página lo oculta.
  if (!deps.tokenQuota) return json(200, { usage: null, reason: 'config' });
  try {
    const snap = await deps.tokenQuota.snapshot(tool, await deps.tokenQuota.bucket(tool, { userId, ip: clientIp(req) }));
    return json(200, snap === 'missing' ? { usage: null, reason: 'migracion' } : { usage: snap });
  } catch {
    return json(503, { error: 'No pudimos leer tu uso en este momento.', reason: 'supabase' });
  }
};

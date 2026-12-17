/**
 * Cupo diario de las IA públicas, guardado en Supabase (función ia_consume, solo service_role): lo
 * comparten todas las instancias de Netlify, a diferencia del freno por minuto en memoria.
 * - Por visitante: la IP se resume con SHA-256 junto al día y la ruta; nunca se guarda la IP.
 * - Global por ruta: un tope para el día entero, aunque el abuso venga de muchas IP.
 * Si Supabase está configurado y no responde, se niega (cerrado): sin cupo comprobado no hay IA.
 * Sin configurar (desarrollo local), o mientras falta la migración 20260105 (la función no existe), se
 * deja pasar con un aviso en los logs y quedan solo los frenos por minuto.
 */
export type DailyQuota = (ip: string) => Promise<'ok' | 'over' | 'error'>;
export type DailyLimits = { perVisitor: number; global: number };

const TIMEOUT_MS = 4_000;

const httpsOrigin = (value: string | undefined) => {
  try {
    const url = new URL((value ?? '').trim());
    return url.protocol === 'https:' ? url.origin : null;
  } catch {
    return null;
  }
};

const sha256 = async (text: string) => {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
};

const today = (now: number) => new Date(now).toISOString().slice(0, 10);

export const createDailyQuota = (
  env: Record<string, string | undefined>,
  fetchImpl: typeof fetch,
  route: string,
  limits: DailyLimits,
  now: () => number = Date.now,
): DailyQuota | null => {
  const base = httpsOrigin(env.SUPABASE_URL || env.VITE_SUPABASE_URL);
  const key = env.SUPABASE_SECRET_KEY?.trim();
  if (!base || !key) return null;

  const consume = async (bucket: string, limit: number): Promise<boolean | 'missing'> => {
    const res = await fetchImpl(`${base}/rest/v1/rpc/ia_consume`, {
      method: 'POST',
      headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_bucket: bucket, p_limit: limit }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    // 404: la función ia_consume aún no está en la base (falta correr la migración).
    if (res.status === 404) {
      res.body?.cancel().catch(() => {});
      return 'missing';
    }
    if (!res.ok) {
      res.body?.cancel().catch(() => {});
      throw new Error(`HTTP ${res.status}`);
    }
    return (await res.json()) === true;
  };

  return async (ip) => {
    try {
      const visitor = await sha256(`${route}|${today(now())}|${ip}`);
      // Primero el visitante: si ya gastó su cupo no se descuenta del global.
      const mine = await consume(`${route}:v:${visitor.slice(0, 40)}`, limits.perVisitor);
      if (mine === 'missing') {
        console.warn('[ia] falta la función ia_consume en Supabase (migración 20260105): el cupo diario no se aplica');
        return 'ok';
      }
      if (!mine) return 'over';
      return (await consume(`${route}:global`, limits.global)) === false ? 'over' : 'ok';
    } catch (err) {
      console.warn(`[ia] no se pudo revisar el cupo diario (${err instanceof Error ? err.message.slice(0, 40) : 'error'})`);
      return 'error';
    }
  };
};

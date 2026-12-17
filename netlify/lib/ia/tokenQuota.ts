/**
 * Uso de la IA en tokens (como ChatGPT, Gemini o Claude), guardado en Supabase y compartido por todas
 * las instancias de Netlify. Esmeralda cuenta por cuenta (hoy y esta semana); las herramientas públicas,
 * por visitante (hoy), con un resumen HMAC de la IP: nunca se guarda la IP.
 * Los días y las semanas van en hora de Colombia (UTC-5, sin horario de verano): el día empieza a las
 * 12:00 a.m. y la semana el lunes a las 12:00 a.m.
 */
export type UsageTool = 'chat' | 'ats' | 'neon' | 'quimica';
export type TokenLimits = { day: number; week?: number };
export type UsageWindow = { used: number; limit: number; resetAt: string };
export type UsageSnapshot = { tool: UsageTool; day: UsageWindow; week?: UsageWindow };

/** Topes por herramienta. Esmeralda tiene también tope semanal, como los planes de las IA conocidas. */
export const TOKEN_LIMITS: Record<UsageTool, TokenLimits> = {
  chat: { day: 60_000, week: 250_000 },
  ats: { day: 30_000 },
  neon: { day: 40_000 },
  quimica: { day: 40_000 },
};

const OFFSET_MS = 5 * 60 * 60_000; // Colombia: UTC-5 todo el año.
const DAY_MS = 24 * 60 * 60_000;
const TIMEOUT_MS = 4_000;

/** Fecha (YYYY-MM-DD) en Colombia, inicio del día y de la semana (lunes) y sus reinicios, en UTC. */
export const periods = (now: number) => {
  const local = now - OFFSET_MS;
  const dayStartLocal = Math.floor(local / DAY_MS) * DAY_MS;
  const weekday = (new Date(dayStartLocal).getUTCDay() + 6) % 7; // 0 = lunes
  const weekStartLocal = dayStartLocal - weekday * DAY_MS;
  const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
  return {
    today: iso(dayStartLocal),
    weekStart: iso(weekStartLocal),
    dayReset: new Date(dayStartLocal + DAY_MS + OFFSET_MS).toISOString(),
    weekReset: new Date(weekStartLocal + 7 * DAY_MS + OFFSET_MS).toISOString(),
  };
};

/** Tokens aproximados de un texto cuando el proveedor no los informa (unos 4 caracteres por token). */
export const estimateTokens = (chars: number) => Math.ceil(chars / 4);

const httpsOrigin = (value: string | undefined) => {
  try {
    const url = new URL((value ?? '').trim());
    return url.protocol === 'https:' ? url.origin : null;
  } catch {
    return null;
  }
};

const hmac = async (key: string, text: string) => {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(text));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, '0')).join('').slice(0, 40);
};

export type TokenQuota = {
  /** Clave de uso: la cuenta en Esmeralda, el resumen de la IP en las herramientas públicas. */
  bucket: (tool: UsageTool, who: { userId?: string; ip: string }) => Promise<string>;
  /** Cuánto lleva; 'missing' si falta la migración 20260106 en Supabase. */
  snapshot: (tool: UsageTool, bucket: string) => Promise<UsageSnapshot | 'missing'>;
  add: (bucket: string, tokens: number) => Promise<void>;
};

export const createTokenQuota = (env: Record<string, string | undefined>, fetchImpl: typeof fetch, now: () => number = Date.now): TokenQuota | null => {
  const base = httpsOrigin(env.SUPABASE_URL || env.VITE_SUPABASE_URL);
  const key = env.SUPABASE_SECRET_KEY?.trim();
  if (!base || !key) return null;
  const salt = env.IA_USAGE_SALT?.trim() || key;

  const rpc = async (fn: string, args: Record<string, unknown>) => {
    const res = await fetchImpl(`${base}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (res.status === 404) {
      res.body?.cancel().catch(() => {});
      return 'missing' as const;
    }
    if (!res.ok) {
      res.body?.cancel().catch(() => {});
      throw new Error(`HTTP ${res.status}`);
    }
    return res.json() as Promise<unknown>;
  };

  return {
    bucket: async (tool, who) => (tool === 'chat' && who.userId ? `chat:u:${who.userId}` : `${tool}:v:${await hmac(salt, `${tool}|${who.ip}`)}`),
    snapshot: async (tool, bucket) => {
      const limits = TOKEN_LIMITS[tool];
      const p = periods(now());
      const day = await rpc('ia_tokens_used', { p_bucket: bucket, p_since: p.today });
      if (day === 'missing') return 'missing';
      const week = limits.week ? await rpc('ia_tokens_used', { p_bucket: bucket, p_since: p.weekStart }) : null;
      return {
        tool,
        day: { used: Number(day) || 0, limit: limits.day, resetAt: p.dayReset },
        ...(limits.week ? { week: { used: Number(week) || 0, limit: limits.week, resetAt: p.weekReset } } : {}),
      };
    },
    add: async (bucket, tokens) => {
      const n = Math.round(tokens);
      if (!(n >= 1)) return;
      await rpc('ia_tokens_add', { p_bucket: bucket, p_day: periods(now()).today, p_tokens: Math.min(n, 200_000) });
    },
  };
};

/** Si ya no queda cupo: el de hoy o el de la semana. */
export const exhausted = (s: UsageSnapshot): 'day' | 'week' | null =>
  s.week && s.week.used >= s.week.limit ? 'week' : s.day.used >= s.day.limit ? 'day' : null;

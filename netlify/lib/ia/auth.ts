/**
 * Verificación de la sesión de Supabase en el servidor. El navegador envía su access_token en
 * `Authorization: Bearer ...` y aquí se confirma con Supabase Auth (GET /auth/v1/user): así el
 * bloqueo de Esmeralda no depende de lo que muestre la página. Además exige la verificación en dos
 * pasos (claim aal2 del token). Cerrado por defecto: sin configuración
 * o si Supabase no responde, no se atiende (503), nunca se deja pasar.
 */
export type AuthResult =
  | { ok: true; userId: string; status?: undefined }
  | { ok: false; status: 401 | 503; userId?: undefined };

export type VerifyUser = (req: Request) => Promise<AuthResult>;

const TIMEOUT_MS = 5_000;
// Un JWT de Supabase mide menos de ~1.500 caracteres; más que esto no es un token legítimo.
const MAX_TOKEN_CHARS = 4096;
const JWT_SHAPE = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

type Env = Record<string, string | undefined>;

/** URL del proyecto: https, o http solo hacia este equipo (Supabase local). Sin barra final. */
const projectUrl = (env: Env): string | null => {
  try {
    const url = new URL((env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').trim());
    const safe = url.protocol === 'https:' || (url.protocol === 'http:' && LOCAL_HOSTS.has(url.hostname));
    return safe ? url.origin : null;
  } catch {
    return null;
  }
};

/** Clave PUBLICABLE (sb_publishable_...), pública por diseño: la que identifica al proyecto ante Auth. */
const publishableKey = (env: Env) => (env.SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim();

/** Saca el token de `Authorization: Bearer <token>`; null si falta o no tiene forma de JWT. */
export const bearerToken = (req: Request): string | null => {
  const header = req.headers.get('authorization') ?? '';
  const match = /^Bearer\s+(\S+)$/i.exec(header);
  const token = match?.[1];
  return token && token.length <= MAX_TOKEN_CHARS && JWT_SHAPE.test(token) ? token : null;
};

/**
 * Nivel de seguridad (claim `aal`) del token. Solo se lee después de que Supabase lo validó: la firma ya
 * está comprobada. 'aal2' = entró con contraseña y con el código de su app de autenticación.
 */
export const tokenAal = (token: string): string | null => {
  try {
    const part = token.split('.')[1] ?? '';
    const json = JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '='))) as { aal?: unknown };
    return typeof json?.aal === 'string' ? json.aal : null;
  } catch {
    return null;
  }
};

export const isAuthConfigured = (env: Env) => projectUrl(env) !== null && publishableKey(env) !== '';

export const createVerifyUser =
  (env: Env, fetchImpl: typeof fetch): VerifyUser =>
  async (req) => {
    const base = projectUrl(env);
    const apikey = publishableKey(env);
    // Cerrado por defecto: sin Supabase configurado en el servidor, nadie entra.
    if (!base || !apikey) return { ok: false, status: 503 };

    const token = bearerToken(req);
    if (!token) return { ok: false, status: 401 };

    try {
      const res = await fetchImpl(`${base}/auth/v1/user`, {
        method: 'GET',
        headers: { apikey, Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      // Token vencido, revocado o falso: Supabase responde 401 (o 403).
      if (res.status === 401 || res.status === 403) {
        res.body?.cancel().catch(() => {});
        return { ok: false, status: 401 };
      }
      if (!res.ok) {
        res.body?.cancel().catch(() => {});
        console.warn(`[ia] Supabase Auth respondió ${res.status} al verificar una sesión`);
        return { ok: false, status: 503 };
      }
      const user = (await res.json()) as { id?: unknown; is_anonymous?: unknown } | null;
      // Solo cuentas reales: sin sesiones anónimas y con un id de usuario válido.
      if (!user || typeof user.id !== 'string' || !UUID.test(user.id) || user.is_anonymous === true) {
        return { ok: false, status: 401 };
      }
      // Verificación en dos pasos obligatoria: una sesión abierta solo con la contraseña no entra.
      if (tokenAal(token) !== 'aal2') return { ok: false, status: 401 };
      return { ok: true, userId: user.id };
    } catch {
      // Nunca se registra el error original: el mensaje podría incluir partes de la petición.
      console.warn('[ia] no se pudo verificar la sesión con Supabase');
      return { ok: false, status: 503 };
    }
  };

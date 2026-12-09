/**
 * Configuración del proveedor de IA. Todo sale de variables de entorno: cambiar de OpenRouter a un
 * servidor propio (Ollama, vLLM, LM Studio) es cambiar AI_BASE_URL y AI_MODEL, sin tocar código.
 */
export type AIConfig = {
  baseUrl: string;
  apiKey: string;
  /** Modelo principal. */
  model: string;
  /** Modelos de respaldo, en orden: OpenRouter los prueba si el principal falla o agota su cupo. */
  fallbacks: string[];
};

export const DEFAULT_BASE_URL = 'https://openrouter.ai/api/v1';
export const DEFAULT_MODEL = 'nvidia/nemotron-3-ultra-550b-a55b:free';

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

/** La key solo viaja cifrada: http únicamente hacia este mismo equipo (Ollama local, por ejemplo). */
const isSafeBaseUrl = (value: string) => {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || (url.protocol === 'http:' && LOCAL_HOSTS.has(url.hostname));
  } catch {
    return false;
  }
};

export const readConfig = (env: Record<string, string | undefined>): AIConfig | null => {
  const apiKey = env.AI_API_KEY?.trim();
  if (!apiKey) return null;
  const baseUrl = (env.AI_BASE_URL?.trim() || DEFAULT_BASE_URL).replace(/\/+$/, '');
  if (!isSafeBaseUrl(baseUrl)) return null;
  // AI_MODEL acepta una lista separada por comas: "principal,respaldo1,respaldo2".
  const models = [...new Set((env.AI_MODEL ?? '').split(',').map((m) => m.trim()).filter(Boolean))];
  const [model = DEFAULT_MODEL, ...fallbacks] = models;
  return { baseUrl, apiKey, model, fallbacks };
};

const originOf = (value: string | undefined) => {
  if (!value) return null;
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
};

/**
 * Orígenes desde los que se acepta el chat: el dominio del sitio y los de Netlify (URL principal y
 * la de la rama o vista previa). localhost solo cuando lo pide el servidor de desarrollo.
 */
export const allowedOrigins = (env: Record<string, string | undefined>): string[] => {
  const origins = [env.SITE_URL, env.URL, env.DEPLOY_PRIME_URL].map(originOf).filter((o): o is string => !!o);
  if (env.AI_ALLOW_LOCALHOST === '1') origins.push('http://localhost:3000', 'http://127.0.0.1:3000');
  return [...new Set(origins)];
};

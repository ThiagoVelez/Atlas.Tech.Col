/**
 * Configuración del proveedor de IA. Todo sale de variables de entorno: cambiar de OpenRouter a un
 * servidor propio (Ollama, vLLM, LM Studio) es cambiar AI_BASE_URL y AI_MODEL, sin tocar código.
 */
export type AIConfig = { baseUrl: string; apiKey: string; model: string; fallbacks: string[] };

export const DEFAULT_BASE_URL = 'https://openrouter.ai/api/v1';
// Gemma 4 26B A4B (Google, abierto): rápido (≈3,8 B parámetros activos), bueno en español y se puede alojar en un servidor propio.
export const DEFAULT_MODEL = 'google/gemma-4-26b-a4b-it:free';

/**
 * Modelos de respaldo: los gratuitos se saturan seguido (error 429 del proveedor). OpenRouter prueba
 * el siguiente de la lista si el principal falla. Se cambian con AI_FALLBACK_MODELS (separados por
 * coma, "none" para ninguno); solo aplican con OpenRouter, que acepta hasta 3 modelos en total.
 */
export const DEFAULT_FALLBACKS = ['nvidia/nemotron-3-ultra-550b-a55b:free', 'openrouter/free'];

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
  const model = env.AI_MODEL?.trim() || DEFAULT_MODEL;
  const raw = env.AI_FALLBACK_MODELS?.trim();
  const list = raw === 'none' ? [] : raw ? raw.split(',').map((m) => m.trim()).filter(Boolean) : DEFAULT_FALLBACKS;
  const fallbacks = baseUrl === DEFAULT_BASE_URL ? [...new Set(list)].filter((m) => m !== model).slice(0, 2) : [];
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

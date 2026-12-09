/**
 * Configuración del proveedor de IA. Todo sale de variables de entorno: cambiar de OpenRouter a un
 * servidor propio (Ollama, vLLM, LM Studio) es cambiar AI_BASE_URL y AI_MODEL, sin tocar código.
 */
export type AIConfig = { baseUrl: string; apiKey: string; model: string };

export const DEFAULT_BASE_URL = 'https://openrouter.ai/api/v1';
export const DEFAULT_MODEL = 'nvidia/nemotron-3-ultra-550b-a55b:free';

export const readConfig = (env: Record<string, string | undefined>): AIConfig | null => {
  const apiKey = env.AI_API_KEY?.trim();
  if (!apiKey) return null;
  const baseUrl = (env.AI_BASE_URL?.trim() || DEFAULT_BASE_URL).replace(/\/+$/, '');
  const model = env.AI_MODEL?.trim() || DEFAULT_MODEL;
  return { baseUrl, apiKey, model };
};

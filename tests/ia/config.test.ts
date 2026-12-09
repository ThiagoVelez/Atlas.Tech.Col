import { describe, expect, test } from 'vitest';
import { allowedOrigins, readConfig } from '../../netlify/lib/ia/config';

describe('readConfig', () => {
  test('sin AI_API_KEY no hay configuración', () => {
    expect(readConfig({})).toBeNull();
  });

  test('usa OpenRouter y Gemma por defecto, con modelos de respaldo', () => {
    expect(readConfig({ AI_API_KEY: 'k' })).toEqual({
      baseUrl: 'https://openrouter.ai/api/v1',
      apiKey: 'k',
      model: 'google/gemma-4-26b-a4b-it:free',
      fallbacks: ['nvidia/nemotron-3-ultra-550b-a55b:free', 'openrouter/free'],
    });
  });

  test('permite cambiar de proveedor y quita la barra final', () => {
    expect(readConfig({ AI_API_KEY: 'k', AI_BASE_URL: 'http://localhost:11434/v1/', AI_MODEL: 'qwen3' })).toEqual({
      baseUrl: 'http://localhost:11434/v1',
      apiKey: 'k',
      model: 'qwen3',
      fallbacks: [],
    });
  });

  test('los respaldos se configuran, no repiten el principal y son máximo 2', () => {
    const env = { AI_API_KEY: 'k', AI_MODEL: 'a:free', AI_FALLBACK_MODELS: ' a:free, b:free ,c:free,d:free' };
    expect(readConfig(env)?.fallbacks).toEqual(['b:free', 'c:free']);
    expect(readConfig({ AI_API_KEY: 'k', AI_FALLBACK_MODELS: 'none' })?.fallbacks).toEqual([]);
  });
});

describe('readConfig: nunca envía la key sin cifrar', () => {
  test('rechaza un proveedor http que no es local', () => {
    expect(readConfig({ AI_API_KEY: 'k', AI_BASE_URL: 'http://proveedor.com/v1' })).toBeNull();
  });

  test('acepta http solo en localhost o 127.0.0.1', () => {
    expect(readConfig({ AI_API_KEY: 'k', AI_BASE_URL: 'http://127.0.0.1:11434/v1' })?.baseUrl).toBe('http://127.0.0.1:11434/v1');
  });

  test('rechaza una dirección inválida', () => {
    expect(readConfig({ AI_API_KEY: 'k', AI_BASE_URL: 'no es una url' })).toBeNull();
  });
});

describe('allowedOrigins', () => {
  test('incluye el dominio del sitio y los de Netlify, sin rutas', () => {
    expect(
      allowedOrigins({ SITE_URL: 'https://atlas.co/', URL: 'https://atlas.netlify.app', DEPLOY_PRIME_URL: 'https://rama--atlas.netlify.app' }),
    ).toEqual(['https://atlas.co', 'https://atlas.netlify.app', 'https://rama--atlas.netlify.app']);
  });

  test('solo permite localhost en desarrollo', () => {
    expect(allowedOrigins({})).toEqual([]);
    expect(allowedOrigins({ AI_ALLOW_LOCALHOST: '1' })).toEqual(['http://localhost:3000', 'http://127.0.0.1:3000']);
  });
});

import { describe, expect, test } from 'vitest';
import { allowedOrigins, readConfig } from '../../netlify/lib/ia/config';

describe('readConfig', () => {
  test('sin AI_API_KEY no hay configuración', () => {
    expect(readConfig({})).toBeNull();
  });

  test('usa OpenRouter y Nemotron por defecto', () => {
    expect(readConfig({ AI_API_KEY: 'k' })).toEqual({
      baseUrl: 'https://openrouter.ai/api/v1',
      apiKey: 'k',
      model: 'nvidia/nemotron-3-ultra-550b-a55b:free',
      fallbacks: [],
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

  test('AI_MODEL con comas: el primero es el principal y el resto, respaldos en orden', () => {
    expect(readConfig({ AI_API_KEY: 'k', AI_MODEL: 'google/gemma:free, google/gemma-31b:free ,nvidia/nemotron:free' })).toMatchObject({
      model: 'google/gemma:free',
      fallbacks: ['google/gemma-31b:free', 'nvidia/nemotron:free'],
    });
  });

  test('ignora huecos y repetidos en la lista', () => {
    expect(readConfig({ AI_API_KEY: 'k', AI_MODEL: ' ,a:free,, a:free ,b:free,' })).toMatchObject({ model: 'a:free', fallbacks: ['b:free'] });
  });

  test('una lista vacía usa el modelo por defecto', () => {
    expect(readConfig({ AI_API_KEY: 'k', AI_MODEL: ' , ' })).toMatchObject({
      model: 'nvidia/nemotron-3-ultra-550b-a55b:free',
      fallbacks: [],
    });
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

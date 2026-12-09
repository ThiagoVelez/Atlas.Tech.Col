import { describe, expect, test } from 'vitest';
import { readConfig } from '../../netlify/lib/ia/config';

describe('readConfig', () => {
  test('sin AI_API_KEY no hay configuración', () => {
    expect(readConfig({})).toBeNull();
  });

  test('usa OpenRouter y Nemotron por defecto', () => {
    expect(readConfig({ AI_API_KEY: 'k' })).toEqual({
      baseUrl: 'https://openrouter.ai/api/v1',
      apiKey: 'k',
      model: 'nvidia/nemotron-3-ultra-550b-a55b:free',
    });
  });

  test('permite cambiar de proveedor y quita la barra final', () => {
    expect(readConfig({ AI_API_KEY: 'k', AI_BASE_URL: 'http://localhost:11434/v1/', AI_MODEL: 'qwen3' })).toEqual({
      baseUrl: 'http://localhost:11434/v1',
      apiKey: 'k',
      model: 'qwen3',
    });
  });
});

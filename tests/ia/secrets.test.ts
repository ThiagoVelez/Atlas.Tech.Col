import { describe, expect, test } from 'vitest';
import { findSecrets } from '../../scripts/secret-patterns.mjs';

const OPENROUTER = 'sk-or-v1-' + 'a1'.repeat(32);

describe('findSecrets', () => {
  test('detecta una key de OpenRouter', () => {
    expect(findSecrets(`const k = "${OPENROUTER}";`)).toHaveLength(1);
  });

  test('detecta keys estilo sk- de otros proveedores', () => {
    expect(findSecrets('OPENAI=sk-' + 'Ab9_'.repeat(10))).toHaveLength(1);
  });

  test('no confunde palabras que contienen sk-', () => {
    expect(findSecrets('task-' + 'x'.repeat(40))).toEqual([]);
  });

  test('detecta una key de Tavily', () => {
    expect(findSecrets('SEARCH_API_KEY=tvly-' + 'dev-Ab12'.repeat(4))).toHaveLength(1);
    expect(findSecrets('tvly-corta')).toEqual([]);
  });

  test('detecta keys de Resend y la clave secreta de Supabase, no la publicable', () => {
    expect(findSecrets('RESEND_API_KEY=re_' + 'AbCd1234' + '_' + 'x9Y8'.repeat(6))).toHaveLength(1);
    expect(findSecrets('SUPABASE_SECRET_KEY=sb_secret_' + 'Ab12_-'.repeat(6))).toHaveLength(1);
    expect(findSecrets('VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_' + 'Ab12'.repeat(8))).toEqual([]);
    expect(findSecrets('const are_you_ready_for_this_long_identifier = 1')).toEqual([]);
  });

  test('ignora textos cortos con forma de key', () => {
    expect(findSecrets('sk-or-v1-corta')).toEqual([]);
  });

  test('detecta el valor exacto de una key conocida', () => {
    expect(findSecrets('hola XYZ123456789012345 chao', ['XYZ123456789012345'])).toHaveLength(1);
  });

  test('ignora valores conocidos vacíos o muy cortos', () => {
    expect(findSecrets('hola abc', ['abc', '', undefined])).toEqual([]);
  });

  test('nunca devuelve el valor del secreto', () => {
    const found = findSecrets(`a ${OPENROUTER} b XYZ123456789012345`, ['XYZ123456789012345']);
    expect(found.length).toBe(2);
    expect(JSON.stringify(found)).not.toContain(OPENROUTER);
    expect(JSON.stringify(found)).not.toContain('XYZ123456789012345');
  });
});

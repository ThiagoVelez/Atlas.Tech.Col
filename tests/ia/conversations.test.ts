import { describe, expect, test } from 'vitest';
import { newConversationId, sanitizeMessages, titleFrom } from '../../utils/ia/conversations';

describe('conversaciones guardadas', () => {
  test('el título es el comienzo de la primera pregunta', () => {
    expect(titleFrom([{ role: 'user', content: '  Hola   mundo ' }])).toBe('Hola mundo');
    expect(titleFrom([{ role: 'user', content: 'a'.repeat(80) }])).toHaveLength(61);
    expect(titleFrom([])).toBe('Conversación');
  });

  test('sanitizeMessages descarta lo que no tiene la forma esperada', () => {
    const out = sanitizeMessages([
      { role: 'user', content: 'hola' },
      { role: 'system', content: 'no' },
      { role: 'assistant', content: '' },
      { role: 'assistant', content: 'ok', extra: 1, sources: { provider: 'tavily', items: [{ title: 'a', url: 'https://a.com' }, { title: 'b', url: 'javascript:alert(1)' }] } },
      null,
    ]);
    expect(out).toEqual([
      { role: 'user', content: 'hola' },
      { role: 'assistant', content: 'ok', sources: { provider: 'tavily', items: [{ title: 'a', url: 'https://a.com' }] } },
    ]);
    expect(sanitizeMessages('x')).toEqual([]);
  });

  test('genera identificadores uuid distintos', () => {
    const a = newConversationId();
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(newConversationId()).not.toBe(a);
  });
});

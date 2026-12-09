import { describe, expect, test } from 'vitest';
import { allowAll, createRateLimiter } from '../../netlify/lib/ia/rateLimit';

describe('createRateLimiter', () => {
  test('permite hasta el límite y frena el siguiente en la misma ventana', () => {
    const allow = createRateLimiter(6, 60_000);
    for (let i = 0; i < 6; i++) expect(allow('1.1.1.1', 1000 + i)).toBe(true);
    expect(allow('1.1.1.1', 2000)).toBe(false);
  });

  test('otra IP no se afecta', () => {
    const allow = createRateLimiter(1, 60_000);
    expect(allow('1.1.1.1', 0)).toBe(true);
    expect(allow('2.2.2.2', 0)).toBe(true);
  });

  test('vuelve a permitir cuando pasa la ventana', () => {
    const allow = createRateLimiter(6, 60_000);
    for (let i = 0; i < 6; i++) allow('1.1.1.1', 1000 + i);
    expect(allow('1.1.1.1', 2000)).toBe(false);
    expect(allow('1.1.1.1', 61_006)).toBe(true);
  });

  test('peek dice si hay cupo sin gastarlo', () => {
    const allow = createRateLimiter(1, 60_000);
    expect(allow.peek('1.1.1.1', 0)).toBe(true);
    expect(allow.peek('1.1.1.1', 0)).toBe(true);
    expect(allow('1.1.1.1', 0)).toBe(true);
    expect(allow.peek('1.1.1.1', 0)).toBe(false);
  });

  test('allowAll: si un freno dice que no, los demás no gastan su cupo', () => {
    const perIp = createRateLimiter(1, 60_000);
    const global = createRateLimiter(1, 60_000);
    expect(global('global', 0)).toBe(true); // otro visitante gastó el cupo global
    expect(allowAll(0, [perIp, '1.1.1.1'], [global, 'global'])).toBe(false);
    expect(perIp('1.1.1.1', 0)).toBe(true);
  });

  test('allowAll: si todos dicen que sí, todos cuentan el intento', () => {
    const perIp = createRateLimiter(1, 60_000);
    const global = createRateLimiter(5, 60_000);
    expect(allowAll(0, [perIp, '1.1.1.1'], [global, 'global'])).toBe(true);
    expect(perIp.peek('1.1.1.1', 0)).toBe(false);
  });

  test('un intento frenado no alarga el castigo', () => {
    const allow = createRateLimiter(1, 60_000);
    expect(allow('1.1.1.1', 0)).toBe(true);
    expect(allow('1.1.1.1', 59_000)).toBe(false);
    expect(allow('1.1.1.1', 60_001)).toBe(true);
  });
});

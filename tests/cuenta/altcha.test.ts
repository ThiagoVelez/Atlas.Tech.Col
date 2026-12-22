import { beforeEach, describe, expect, it, vi } from 'vitest';

const rpc = vi.hoisted(() => vi.fn());
vi.mock('../../utils/supabase', () => ({ supabase: { rpc } }));

import { compactSolution, fetchChallenge, isCaptchaError } from '../../utils/altcha';

const nonce = 'ab'.repeat(16);
const signature = 'cd'.repeat(32);
const payload = (over: object = {}) =>
  btoa(JSON.stringify({ challenge: { parameters: { nonce, ...over }, signature }, solution: { counter: 113, derivedKey: '00ff' } }));

describe('compactSolution', () => {
  it('arma el formato que espera la base de datos', () => {
    expect(compactSolution(payload(), 1797941046)).toBe(`${nonce}.1797941046.113.${signature}`);
  });

  it('devuelve null si el contenido no es una solución', () => {
    expect(compactSolution('%%%', 1797941046)).toBeNull();
    expect(compactSolution(btoa('{}'), 1797941046)).toBeNull();
    expect(compactSolution(payload({ nonce: 'corto' }), 1797941046)).toBeNull();
  });
});

describe('fetchChallenge', () => {
  beforeEach(() => rpc.mockReset());

  it('entrega el reto de la base de datos', async () => {
    rpc.mockResolvedValue({ data: { signature }, error: null });
    await expect(fetchChallenge()).resolves.toEqual({ signature });
    expect(rpc).toHaveBeenCalledWith('altcha_challenge');
  });

  it('sin la migración sigue sin captcha, pero cualquier otro fallo es un error', async () => {
    rpc.mockResolvedValue({ data: null, error: { code: 'PGRST202' } });
    await expect(fetchChallenge()).resolves.toBeNull();
    rpc.mockResolvedValue({ data: null, error: { code: '', message: 'Failed to fetch' } });
    await expect(fetchChallenge()).rejects.toThrow();
  });
});

it('reconoce el rechazo de la base de datos', () => {
  expect(isCaptchaError('captcha: verificacion requerida o vencida')).toBe(true);
  expect(isCaptchaError('Invalid login credentials')).toBe(false);
});

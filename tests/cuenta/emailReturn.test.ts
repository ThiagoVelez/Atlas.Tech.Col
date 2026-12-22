import { expect, it } from 'vitest';
import { emailReturn } from '../../utils/emailReturn';

it('distingue un enlace abierto, uno vencido y una visita normal', () => {
  expect(emailReturn('?code=abc')).toBe('opened');
  expect(emailReturn('?error=access_denied&error_code=otp_expired')).toBe('expired');
  expect(emailReturn('?modo=registro&volver=/ia')).toBeNull();
  expect(emailReturn('')).toBeNull();
});

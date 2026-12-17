import { describe, expect, test } from 'vitest';
import { QR_LIFETIME_S, cleanCode, isValidCode, qrImageSrc, secondsLeft, tokenAal } from '../../utils/mfa';

describe('verificación en dos pasos', () => {
  test('el código queda en 6 dígitos aunque se pegue con espacios', () => {
    expect(cleanCode('123 456')).toBe('123456');
    expect(cleanCode('12a34-5678')).toBe('123456');
    expect(isValidCode('123456')).toBe(true);
    expect(isValidCode('12345')).toBe(false);
  });
  test('el QR dura un minuto', () => {
    expect(secondsLeft(0, 0)).toBe(QR_LIFETIME_S);
    expect(secondsLeft(0, 59_500)).toBe(1);
    expect(secondsLeft(0, 61_000)).toBe(0);
  });
  test('el QR se codifica: un # del SVG no corta la imagen', () => {
    const src = qrImageSrc('data:image/svg+xml;utf-8,<svg fill="#fff"></svg>');
    expect(src.startsWith('data:image/svg+xml;charset=utf-8,%3Csvg')).toBe(true);
    expect(src).not.toContain('#');
  });
  test('lee el nivel del token', () => {
    const tok = (o: object) => `a.${Buffer.from(JSON.stringify(o)).toString('base64url')}.c`;
    expect(tokenAal(tok({ aal: 'aal2' }))).toBe('aal2');
    expect(tokenAal(tok({ aal: 'aal1' }))).toBe('aal1');
    expect(tokenAal('basura')).toBeNull();
  });
});

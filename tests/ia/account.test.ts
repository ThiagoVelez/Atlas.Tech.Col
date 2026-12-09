import { describe, expect, test } from 'vitest';
import { passwordProblem } from '../../utils/passwordPolicy';
import { cuentaUrl, safeReturnPath } from '../../utils/returnPath';
import { abbreviateEmail } from '../../components/NavbarCuenta';

describe('passwordProblem', () => {
  test('rechaza contraseñas cortas', () => expect(passwordProblem('Corta1!')).toMatch(/al menos 12/));
  test('rechaza repetitivas, secuencias y comunes', () => {
    expect(passwordProblem('aaaaaaaaaaaaaa')).not.toBeNull();
    expect(passwordProblem('123456789012')).not.toBeNull();
    expect(passwordProblem('Password1234')).not.toBeNull();
    expect(passwordProblem('qwertyuiop12')).not.toBeNull();
  });
  test('rechaza una que contiene el correo', () => {
    expect(passwordProblem('mariaperez-2026-ok', 'mariaperez@correo.co')).toMatch(/correo/);
  });
  test('rechaza más de 72 caracteres', () => expect(passwordProblem('a1b2c3d4e5f6'.repeat(7))).toMatch(/72/));
  test('acepta una frase larga', () => expect(passwordProblem('mi gato come atun los martes', 'x@y.co')).toBeNull());
});

describe('safeReturnPath', () => {
  test('acepta rutas internas', () => {
    expect(safeReturnPath('/ia')).toBe('/ia');
    expect(safeReturnPath('/servicios?x=1')).toBe('/servicios?x=1');
  });
  test('rechaza redirecciones abiertas y rutas raras', () => {
    for (const bad of ['//evil.com', '/\\evil.com', 'https://evil.com', 'javascript:alert(1)', 'ia', '', '/ia\n', '/no-existe', '/cuenta', null, undefined]) {
      expect(safeReturnPath(bad as string | null)).toBeNull();
    }
  });
});

describe('cuentaUrl', () => {
  test('arma el modo y la ruta de retorno', () => {
    expect(cuentaUrl('register', '/ia')).toBe('/cuenta?modo=registro&volver=%2Fia');
    expect(cuentaUrl('login')).toBe('/cuenta');
    expect(cuentaUrl('login', '//evil.com')).toBe('/cuenta');
  });
});

describe('abbreviateEmail', () => {
  test('recorta los correos largos y deja los cortos', () => {
    expect(abbreviateEmail('a@b.co')).toBe('a@b.co');
    expect(abbreviateEmail('nombre.muy.largo.de.persona@gmail.com', 22).length).toBeLessThanOrEqual(24);
  });
});
